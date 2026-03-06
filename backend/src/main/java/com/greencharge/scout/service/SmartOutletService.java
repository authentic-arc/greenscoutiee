package com.greencharge.scout.service;

import com.greencharge.scout.service.LocationStatsCache.LocationStats;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Optional;

/**
 * Smart outlet: enables charging only when solar_score >= threshold OR wind_score >= threshold.
 * Otherwise "Waiting for clean energy…". Supports override for demo.
 */
@Service
@RequiredArgsConstructor
public class SmartOutletService {

    @Value("${smart-outlet.solar-threshold:0.4}")
    private double solarThreshold;

    @Value("${smart-outlet.wind-threshold:0.35}")
    private double windThreshold;

    @Value("${smart-outlet.override-for-demo:false}")
    private boolean overrideForDemo;

    private final LocationStatsCache cache;

    @Data
    public static class SmartOutletStatus {
        private String status;           // Waiting for clean energy… | Ready to charge | Charging (clean) | Charging (grid assist)
        private String nextWindow;       // e.g. "14:00 (solar peak)"
        private boolean ready;
    }

    public Optional<SmartOutletStatus> getStatus(String locationId) {
        LocationStats stats = cache.get(locationId);
        if (stats == null || !stats.isSmartOutlet()) return Optional.empty();

        SmartOutletStatus s = new SmartOutletStatus();
        if (overrideForDemo) {
            s.setStatus("Ready to charge");
            s.setNextWindow("14:00 (solar peak)");
            s.setReady(true);
            return Optional.of(s);
        }

        boolean solarOk = stats.getSolarScore() >= solarThreshold;
        boolean windOk = stats.getWindScore() >= windThreshold;
        if (solarOk || windOk) {
            s.setStatus("Ready to charge");
            s.setReady(true);
            s.setNextWindow(stats.getSolarScore() >= stats.getWindScore() ? "12:00–16:00 (solar peak)" : "06:00–22:00 (wind peak)");
        } else {
            s.setStatus("Waiting for clean energy…");
            s.setReady(false);
            s.setNextWindow(stats.getBestWindow() != null ? stats.getBestWindow() : "14:00 (solar peak)");
        }
        return Optional.of(s);
    }
}
