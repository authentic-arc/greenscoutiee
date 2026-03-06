package com.greencharge.scout.controller;

import com.greencharge.scout.service.*;
import com.greencharge.scout.service.ChargingEstimationService.ChargingEstimate;
import com.greencharge.scout.service.LocationStatsCache.LocationStats;
import com.greencharge.scout.service.SmartOutletService.SmartOutletStatus;
import com.greencharge.scout.service.TimeWindowOptimizer.WindowRecommendation;
import com.greencharge.scout.service.UserScoringService.*;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:3000"}, allowCredentials = "true")
public class ApiController {

    private final LocationStatsCache cache;
    private final LocationRankingEngine rankingEngine;
    private final ChargingEstimationService chargingEstimation;
    private final TimeWindowOptimizer timeWindowOptimizer;
    private final UserScoringService userScoring;
    private final UserAuthService userAuth;
    private final SmartOutletService smartOutletService;
    private final NotificationScheduler notificationScheduler;

    // --- Auth (sign up / log in) ---
    @PostMapping("/auth/signup")
    public ResponseEntity<AuthResponse> signup(@RequestBody AuthRequest req) {
        if (req.getUsername() == null || req.getPassword() == null) {
            return ResponseEntity.badRequest().body(AuthResponse.fail("Username and password required"));
        }
        if (!userAuth.register(req.getUsername(), req.getPassword())) {
            return ResponseEntity.badRequest().body(AuthResponse.fail("Username already taken"));
        }
        String un = req.getUsername().trim();
        userScoring.getOrCreate(un.toLowerCase(), un);
        return ResponseEntity.ok(AuthResponse.ok(req.getUsername()));
    }

    @PostMapping("/auth/login")
    public ResponseEntity<AuthResponse> login(@RequestBody AuthRequest req) {
        if (req.getUsername() == null || req.getPassword() == null) {
            return ResponseEntity.badRequest().body(AuthResponse.fail("Username and password required"));
        }
        if (!userAuth.validate(req.getUsername(), req.getPassword())) {
            return ResponseEntity.status(401).body(AuthResponse.fail("Invalid username or password"));
        }
        return ResponseEntity.ok(AuthResponse.ok(req.getUsername()));
    }

    // --- Map & locations ---
    @GetMapping("/locations")
    public List<LocationDto> locations() {
        return cache.allValues().stream().map(this::toDto).collect(Collectors.toList());
    }

    @GetMapping("/locations/{id}")
    public ResponseEntity<LocationDto> location(@PathVariable String id) {
        return Optional.ofNullable(cache.get(id))
            .map(this::toDto)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    // --- Optimizer: find green charging ---
    @PostMapping("/optimize")
    public ResponseEntity<OptimizerResponse> optimize(@RequestBody OptimizerRequest req) {
        double targetPct = req.getTargetBatteryPct() != null ? req.getTargetBatteryPct() : 100.0;
        Double maxMinutes = req.getMaxChargeMinutes() != null && req.getMaxChargeMinutes() > 0
            ? req.getMaxChargeMinutes() : null;

        Optional<LocationStats> best = rankingEngine.bestForChargingNow(
            req.getLat(), req.getLng(), req.getMaxDistanceKm() != null ? req.getMaxDistanceKm() : 50.0
        );

        if (best.isEmpty()) {
            return ResponseEntity.ok(OptimizerResponse.empty());
        }

        LocationStats loc = best.get();
        ChargingEstimate est = chargingEstimation.estimate(
            req.getCurrentBatteryPct(), targetPct, maxMinutes
        );
        Optional<WindowRecommendation> window = timeWindowOptimizer.getBestWindow(loc.getLocationId(), Instant.now());

        OptimizerResponse out = new OptimizerResponse();
        out.setLocationId(loc.getLocationId());
        out.setLocationName(loc.getDisplayName());
        out.setLat(loc.getLat());
        out.setLng(loc.getLng());
        out.setMinutesToFull(est.getMinutesToFull());
        out.setCleanEnergyAvailability(Math.round(loc.getCleanScore() * 100) / 100.0);
        out.setRecommendedWindow(window.map(w -> w.getWindowStart() + "–" + w.getWindowEnd()).orElse("12:00–16:00"));
        out.setEstimatedChargeGainedPct(Math.round(est.getEstimatedChargeGainedPct() * 10) / 10.0);
        out.setConfidence(Math.round(loc.getConfidence() * 100) / 100.0);
        out.setPrimarySource(loc.getPrimarySource());
        return ResponseEntity.ok(out);
    }

    // --- Smart outlet status ---
    @GetMapping("/smart-outlet/{locationId}")
    public ResponseEntity<SmartOutletStatus> smartOutlet(@PathVariable String locationId) {
        return smartOutletService.getStatus(locationId)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/smart-outlet/{locationId}/notify")
    public ResponseEntity<String> notifyMe(@PathVariable String locationId, @RequestBody(required = false) NotifyRequest body) {
        String userId = body != null && body.getUserId() != null ? body.getUserId() : "anonymous";
        notificationScheduler.subscribe(userId, "notify_me", locationId, body != null ? body.getEndpoint() : null);
        if (!"anonymous".equals(userId)) {
            userScoring.recordNotifyMe(userId.trim().toLowerCase());
        }
        return ResponseEntity.ok("Subscribed");
    }

    // --- Heatmap / rankings ---
    @GetMapping("/rankings/solar")
    public List<LocationDto> topSolar(@RequestParam(defaultValue = "10") int limit) {
        return rankingEngine.topSolar(limit).stream().map(this::toDto).collect(Collectors.toList());
    }

    @GetMapping("/rankings/wind")
    public List<LocationDto> topWind(@RequestParam(defaultValue = "10") int limit) {
        return rankingEngine.topWind(limit).stream().map(this::toDto).collect(Collectors.toList());
    }

    @GetMapping("/rankings/hybrid")
    public List<LocationDto> topHybrid(@RequestParam(defaultValue = "10") int limit) {
        return rankingEngine.topHybrid(limit).stream().map(this::toDto).collect(Collectors.toList());
    }

    // --- Overnight fleet (best hub) ---
    @GetMapping("/fleet/best-hub")
    public List<FleetHubDto> bestOvernightHub(
        @RequestParam(defaultValue = "wind") String sortBy,
        @RequestParam(defaultValue = "10") int limit
    ) {
        List<LocationStats> list = rankingEngine.rankByCleanScore(limit);
        return list.stream().map(s -> {
            FleetHubDto d = new FleetHubDto();
            d.setLocationId(s.getLocationId());
            d.setLocationName(s.getDisplayName());
            d.setWindConsistency(s.getWindScore() > 50 ? "HIGH" : s.getWindScore() > 25 ? "MEDIUM" : "LOW");
            d.setFleetEfficiencyGainPct(Math.round((s.getCleanScore() / 100.0 * 30) * 10) / 10.0);
            d.setConfidence(Math.round(s.getConfidence()));
            d.setUptime(98.5);
            d.setFleetSize(12);
            return d;
        }).collect(Collectors.toList());
    }

    // --- User impact & leaderboard ---
    @GetMapping("/user/{userId}/profile")
    public ResponseEntity<UserProfile> userProfile(@PathVariable String userId) {
        String key = userId != null ? userId.trim().toLowerCase() : "";
        UserProfile p = userScoring.getOrCreate(key, null);
        return ResponseEntity.ok(p);
    }

    @PostMapping("/user/{userId}/session")
    public ResponseEntity<UserProfile> recordSession(
        @PathVariable String userId,
        @RequestBody ChargingSession session
    ) {
        String key = userId != null ? userId.trim().toLowerCase() : "";
        userScoring.recordChargingSession(
            key, session.getLocationId(), session.getCleanScore(), session.getChargeGainedPct()
        );
        return userScoring.getProfile(key).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/leaderboard")
    public List<LeaderboardEntry> leaderboard(@RequestParam(defaultValue = "20") int limit) {
        return userScoring.getLeaderboard(limit);
    }

    @DeleteMapping("/leaderboard")
    public ResponseEntity<Void> clearLeaderboard() {
        userScoring.clearLeaderboard();
        userAuth.clearAll();
        return ResponseEntity.noContent().build();
    }

    // --- DTOs ---
    private LocationDto toDto(LocationStats s) {
        LocationDto d = new LocationDto();
        d.setLocationId(s.getLocationId());
        d.setDisplayName(s.getDisplayName());
        d.setLat(s.getLat());
        d.setLng(s.getLng());
        d.setCleanScore(Math.round(s.getCleanScore() * 100) / 100.0);
        d.setSolarScore(Math.round(s.getSolarScore() * 100) / 100.0);
        d.setWindScore(Math.round(s.getWindScore() * 100) / 100.0);
        d.setConfidence(Math.round(s.getConfidence() * 100) / 100.0);
        d.setPrimarySource(s.getPrimarySource());
        d.setBestWindow(s.getBestWindow());
        d.setSmartOutlet(s.isSmartOutlet());
        d.setDeviceId(s.getDeviceId());
        d.setLastUpdated(s.getLastUpdated() != null ? s.getLastUpdated().toString() : null);
        return d;
    }

    @Data
    public static class LocationDto {
        private String locationId;
        private String displayName;
        private double lat;
        private double lng;
        private double cleanScore;
        private double solarScore;
        private double windScore;
        private double confidence;
        private String primarySource;
        private String bestWindow;
        private boolean smartOutlet;
        private String deviceId;
        private String lastUpdated;
    }

    @Data
    public static class OptimizerRequest {
        private Double currentBatteryPct;
        private Double targetBatteryPct;
        private Double needByMinutesFromNow;
        private Double maxChargeMinutes;
        private Double lat;
        private Double lng;
        private Double maxDistanceKm;
    }

    @Data
    public static class OptimizerResponse {
        private String locationId;
        private String locationName;
        private Double lat;
        private Double lng;
        private double minutesToFull;
        private double cleanEnergyAvailability;
        private String recommendedWindow;
        private double estimatedChargeGainedPct;
        private double confidence;
        private String primarySource;

        public static OptimizerResponse empty() {
            OptimizerResponse r = new OptimizerResponse();
            r.setLocationName("No locations");
            r.setMinutesToFull(0);
            r.setCleanEnergyAvailability(0);
            r.setRecommendedWindow("—");
            r.setEstimatedChargeGainedPct(0);
            r.setConfidence(0);
            return r;
        }
    }

    @Data
    public static class NotifyRequest {
        private String userId;
        private String endpoint;
    }

    @Data
    public static class AuthRequest {
        private String username;
        private String password;
    }

    @Data
    public static class AuthResponse {
        private boolean success;
        private String username;
        private String error;

        public static AuthResponse ok(String username) {
            AuthResponse r = new AuthResponse();
            r.setSuccess(true);
            r.setUsername(username);
            return r;
        }

        public static AuthResponse fail(String error) {
            AuthResponse r = new AuthResponse();
            r.setSuccess(false);
            r.setError(error);
            return r;
        }
    }

    @Data
    public static class FleetHubDto {
        private String locationId;
        private String locationName;
        private String windConsistency;
        private double fleetEfficiencyGainPct;
        private double confidence;
        private double uptime;
        private int fleetSize;
    }
}
