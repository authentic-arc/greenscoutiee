package com.greencharge.scout.service;

import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory HashMap of location_id -> LocationStats for fast ranking and lookup.
 */
@Component
public class LocationStatsCache {

    private final Map<String, LocationStats> stats = new ConcurrentHashMap<>();

    public void put(String locationId, LocationStats s) {
        stats.put(locationId, s);
    }

    public LocationStats get(String locationId) {
        return stats.get(locationId);
    }

    public Map<String, LocationStats> getAll() {
        return new HashMap<>(stats);
    }

    public Collection<LocationStats> allValues() {
        return stats.values();
    }

    public void clear() {
        stats.clear();
    }

    @Data
    @RequiredArgsConstructor
    public static class LocationStats {
        private final String locationId;
        private final String displayName;
        private final double lat;
        private final double lng;
        private double cleanScore;
        private double solarScore;
        private double windScore;
        private double confidence;
        private Instant lastUpdated;
        private String primarySource; // "solar" | "wind" | "hybrid"
        private String bestWindow;    // e.g. "14:00-16:00"
        private boolean smartOutlet;
        private String deviceId;
    }
}
