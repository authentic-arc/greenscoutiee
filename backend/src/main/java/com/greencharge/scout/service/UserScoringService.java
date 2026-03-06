package com.greencharge.scout.service;

import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/**
 * User impact & gamification: green points, clean %, streak, leaderboard.
 */
@Service
@RequiredArgsConstructor
public class UserScoringService {

    private final Map<String, UserProfile> profiles = new ConcurrentHashMap<>();

    @Data
    public static class UserProfile {
        private String userId;
        private String username;
        private double totalCleanEnergyPct;  // weighted by sessions
        private int greenPoints;
        private int streakDays;
        private double co2SavedKg;
        private List<ChargingSession> recentSessions = new ArrayList<>();
    }

    @Data
    public static class ChargingSession {
        private String locationId;
        private double cleanScore;
        private double chargeGainedPct;
        private String timestamp;
    }

    @Data
    public static class LeaderboardEntry {
        private String username;
        private int greenPoints;
        private double cleanChargingPct;
        private int rank;
    }

    public UserProfile getOrCreate(String userId, String username) {
        return profiles.computeIfAbsent(userId, id -> {
            UserProfile p = new UserProfile();
            p.setUserId(id);
            p.setUsername(username != null ? username : "User_" + id.substring(0, Math.min(8, id.length())));
            p.setTotalCleanEnergyPct(0);
            p.setGreenPoints(0);
            p.setStreakDays(0);
            p.setCo2SavedKg(0);
            return p;
        });
    }

    public void recordChargingSession(String userId, String locationId, double cleanScore, double chargeGainedPct) {
        UserProfile p = getOrCreate(userId, null);
        ChargingSession s = new ChargingSession();
        s.setLocationId(locationId);
        s.setCleanScore(cleanScore);
        s.setChargeGainedPct(chargeGainedPct);
        s.setTimestamp(java.time.Instant.now().toString());
        p.getRecentSessions().add(0, s);
        if (p.getRecentSessions().size() > 50) p.getRecentSessions().remove(p.getRecentSessions().size() - 1);

        // Update aggregate clean %
        double totalPct = p.getTotalCleanEnergyPct() * (p.getRecentSessions().size() - 1);
        totalPct = (totalPct + cleanScore) / p.getRecentSessions().size();
        p.setTotalCleanEnergyPct(totalPct);

        // Green points: park = round(cleanScore * durationFactor) where chargeGainedPct = durationMinutes/60; charge session = 30
        int points;
        if (chargeGainedPct > 0 && chargeGainedPct <= 3) {
            // Park with duration: durationFactor = chargeGainedPct (hours)
            points = Math.max(1, (int) Math.round(cleanScore * chargeGainedPct));
        } else if (chargeGainedPct == 0) {
            points = 0;
        } else {
            points = 30; // charge session
        }
        p.setGreenPoints(p.getGreenPoints() + points);

        // CO2 saved rough estimate: 1% charge ≈ 0.01 * 0.1 kg CO2 avoided when using clean
        p.setCo2SavedKg(p.getCo2SavedKg() + (chargeGainedPct / 100.0) * (cleanScore / 100.0) * 0.1);
    }

    public List<LeaderboardEntry> getLeaderboard(int limit) {
        List<UserProfile> all = new ArrayList<>(profiles.values());
        all.sort((a, b) -> Integer.compare(b.getGreenPoints(), a.getGreenPoints()));
        List<LeaderboardEntry> out = new ArrayList<>();
        for (int i = 0; i < Math.min(limit, all.size()); i++) {
            UserProfile p = all.get(i);
            LeaderboardEntry e = new LeaderboardEntry();
            e.setUsername(p.getUsername());
            e.setGreenPoints(p.getGreenPoints());
            e.setCleanChargingPct(p.getTotalCleanEnergyPct());
            e.setRank(i + 1);
            out.add(e);
        }
        return out;
    }

    /** Award 10 points when user subscribes to "Notify me" on Smart Green Outlet. */
    public void recordNotifyMe(String userId) {
        UserProfile p = getOrCreate(userId, null);
        p.setGreenPoints(p.getGreenPoints() + 10);
    }

    /** Clear all leaderboard entries (all user profiles). */
    public void clearLeaderboard() {
        profiles.clear();
    }

    public Optional<UserProfile> getProfile(String userId) {
        return Optional.ofNullable(profiles.get(userId));
    }
}
