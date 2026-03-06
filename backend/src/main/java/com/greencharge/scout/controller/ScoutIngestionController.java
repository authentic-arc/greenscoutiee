package com.greencharge.scout.controller;

import com.greencharge.scout.dto.ScoutPayload;
import com.greencharge.scout.entity.ScoutReading;
import com.greencharge.scout.repository.ScoutReadingRepository;
import com.greencharge.scout.service.CleanScoreService;
import com.greencharge.scout.service.LocationStatsCache;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.Map;

/**
 * REST ingestion endpoint for Scout devices (ESP32). POST JSON per required schema.
 */
@RestController
@RequestMapping("/api/scout")
@RequiredArgsConstructor
public class ScoutIngestionController {

    private final ScoutReadingRepository repository;
    private final CleanScoreService cleanScoreService;
    private final LocationStatsCache cache;

    @PostMapping("/ingest")
    public ResponseEntity<Map<String, Object>> ingest(@Valid @RequestBody ScoutPayload payload) {
        Instant timestamp = parseTimestamp(payload.getTimestamp());
        if (timestamp == null) timestamp = Instant.now();

        double cleanScore = cleanScoreService.computeCleanScoreFromRaw(
            payload.getSolarScore(), payload.getWindScore(),
            payload.getWindStd(), payload.getMeanWindMps(),
            payload.getConfidence(), timestamp, Instant.now()
        );

        ScoutReading reading = ScoutReading.builder()
            .deviceId(payload.getDeviceId())
            .locationId(payload.getLocationId())
            .timestamp(timestamp)
            .meanWindMps(payload.getMeanWindMps())
            .windStd(payload.getWindStd())
            .meanLux(payload.getMeanLux())
            .tempC(payload.getTempC())
            .humidity(payload.getHumidity())
            .solarScore(payload.getSolarScore())
            .windScore(payload.getWindScore())
            .confidence(payload.getConfidence())
            .cleanScore(cleanScore)
            .build();
        repository.save(reading);

        // Update location stats cache
        updateCache(payload, cleanScore, timestamp);

        return ResponseEntity.ok(Map.of(
            "ok", true,
            "location_id", payload.getLocationId(),
            "clean_score", Math.round(cleanScore * 100) / 100.0
        ));
    }

    private void updateCache(ScoutPayload payload, double cleanScore, Instant timestamp) {
        LocationStatsCache.LocationStats existing = cache.get(payload.getLocationId());
        String displayName = existing != null ? existing.getDisplayName() : toDisplayName(payload.getLocationId());
        double lat = existing != null ? existing.getLat() : 0;
        double lng = existing != null ? existing.getLng() : 0;
        boolean smart = existing != null && existing.isSmartOutlet();

        String primary = payload.getSolarScore() >= payload.getWindScore() ? "solar" : "wind";
        String bestWindow = primary.equals("solar") ? "12:00–16:00" : "06:00–22:00";

        LocationStatsCache.LocationStats stats = new LocationStatsCache.LocationStats(
            payload.getLocationId(), displayName, lat, lng
        );
        stats.setCleanScore(cleanScore);
        stats.setSolarScore(payload.getSolarScore() * 100);
        stats.setWindScore(payload.getWindScore() * 100);
        stats.setConfidence(payload.getConfidence() * 100);
        stats.setLastUpdated(timestamp);
        stats.setPrimarySource(primary);
        stats.setBestWindow(bestWindow);
        stats.setSmartOutlet(smart);
        stats.setDeviceId(payload.getDeviceId());
        cache.put(payload.getLocationId(), stats);
    }

    private static String toDisplayName(String locationId) {
        return locationId.replace("_", " ").substring(0, Math.min(locationId.length(), 30));
    }

    private static Instant parseTimestamp(String ts) {
        if (ts == null || ts.isBlank()) return null;
        try {
            return Instant.from(DateTimeFormatter.ISO_DATE_TIME.parse(ts));
        } catch (Exception e) {
            return null;
        }
    }
}
