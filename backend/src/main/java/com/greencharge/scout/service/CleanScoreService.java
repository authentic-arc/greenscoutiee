package com.greencharge.scout.service;

import com.greencharge.scout.entity.ScoutReading;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;

/**
 * Computes clean energy availability score (0-100) per location.
 * clean_score = max(solar_score, wind_score) adjusted by:
 * - time-of-day weighting (solar peaks midday)
 * - data freshness decay
 * - turbulence penalty (wind_std / mean_wind)
 */
@Service
@Slf4j
public class CleanScoreService {

    private static final double FRESHNESS_DECAY_HOURS = 2.0;
    private static final double TURBULENCE_PENALTY_FACTOR = 0.15;

    public double computeCleanScore(ScoutReading r, Instant now) {
        double base = Math.max(r.getSolarScore(), r.getWindScore());

        // Time-of-day: boost solar during 9-16 local, wind neutral
        double todWeight = timeOfDayWeight(r.getTimestamp());
        double solarAdjusted = r.getSolarScore() * todWeight;
        double windAdjusted = r.getWindScore();
        base = Math.max(solarAdjusted, windAdjusted);

        // Turbulence penalty: high wind_std relative to mean reduces wind usefulness
        double turbulencePenalty = 0;
        if (r.getMeanWindMps() > 0.1) {
            double ratio = r.getWindStd() / r.getMeanWindMps();
            turbulencePenalty = Math.min(1, ratio * TURBULENCE_PENALTY_FACTOR);
        }
        base = base * (1 - turbulencePenalty);

        // Data freshness decay
        double ageHours = (now.toEpochMilli() - r.getTimestamp().toEpochMilli()) / (1000.0 * 3600);
        double freshness = Math.max(0, 1 - ageHours / FRESHNESS_DECAY_HOURS);
        base = base * freshness;

        // Confidence from device
        base = base * (0.5 + 0.5 * r.getConfidence());

        return Math.min(100, Math.max(0, base * 100));
    }

    public double computeCleanScoreFromRaw(double solarScore, double windScore, double windStd, double meanWindMps,
                                          double confidence, Instant readingTime, Instant now) {
        double base = Math.max(solarScore, windScore);
        double todWeight = timeOfDayWeight(readingTime);
        double solarAdjusted = solarScore * todWeight;
        base = Math.max(solarAdjusted, windScore);

        double turbulencePenalty = 0;
        if (meanWindMps > 0.1) {
            double ratio = windStd / meanWindMps;
            turbulencePenalty = Math.min(1, ratio * TURBULENCE_PENALTY_FACTOR);
        }
        base = base * (1 - turbulencePenalty);

        double ageHours = (now.toEpochMilli() - readingTime.toEpochMilli()) / (1000.0 * 3600);
        double freshness = Math.max(0, 1 - ageHours / FRESHNESS_DECAY_HOURS);
        base = base * freshness * (0.5 + 0.5 * confidence);

        return Math.min(100, Math.max(0, base * 100));
    }

    private double timeOfDayWeight(Instant instant) {
        ZonedDateTime z = instant.atZone(ZoneId.systemDefault());
        int hour = z.getHour();
        if (hour >= 9 && hour <= 16) return 1.2;
        if (hour >= 7 && hour <= 18) return 1.0;
        return 0.7;
    }

    public double aggregateCleanScore(List<ScoutReading> recent, Instant now) {
        if (recent == null || recent.isEmpty()) return 0;
        return recent.stream()
            .mapToDouble(r -> computeCleanScore(r, now))
            .average()
            .orElse(0);
    }
}
