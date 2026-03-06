package com.greencharge.scout.service;

import com.greencharge.scout.service.LocationStatsCache.LocationStats;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Optional;

/**
 * Recommends best charging window (e.g. solar peak 14:00-16:00) based on location and time.
 */
@Service
@RequiredArgsConstructor
public class TimeWindowOptimizer {

    private final LocationStatsCache cache;

    @Data
    public static class WindowRecommendation {
        private String windowStart;   // HH:mm
        private String windowEnd;
        private String label;         // "solar peak" | "wind peak" | "hybrid"
    }

    public Optional<WindowRecommendation> getBestWindow(String locationId, Instant now) {
        LocationStats stats = cache.get(locationId);
        if (stats == null) return Optional.empty();

        ZonedDateTime z = now.atZone(ZoneId.systemDefault());
        int hour = z.getHour();

        WindowRecommendation rec = new WindowRecommendation();
        if (stats.getSolarScore() >= stats.getWindScore()) {
            // Solar peak typically 12-16
            rec.setWindowStart("12:00");
            rec.setWindowEnd("16:00");
            rec.setLabel("solar peak");
        } else {
            rec.setWindowStart("06:00");
            rec.setWindowEnd("22:00");
            rec.setLabel("wind peak");
        }
        if (stats.getBestWindow() != null && !stats.getBestWindow().isEmpty()) {
            String[] parts = stats.getBestWindow().split("-");
            if (parts.length >= 2) {
                rec.setWindowStart(parts[0].trim());
                rec.setWindowEnd(parts[1].trim());
            }
        }
        return Optional.of(rec);
    }

    public String formatWindow(Instant start, Instant end) {
        DateTimeFormatter f = DateTimeFormatter.ofPattern("HH:mm").withZone(ZoneId.systemDefault());
        return f.format(start) + "–" + f.format(end);
    }
}
