package com.greencharge.scout.service;

import com.greencharge.scout.service.LocationStatsCache.LocationStats;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Ranking engine using PriorityQueue for best locations by clean score and other criteria.
 */
@Service
@RequiredArgsConstructor
public class LocationRankingEngine {

    private final LocationStatsCache cache;

    /** Best locations by clean score (descending). */
    public List<LocationStats> rankByCleanScore(int limit) {
        PriorityQueue<LocationStats> pq = new PriorityQueue<>(
            (a, b) -> Double.compare(b.getCleanScore(), a.getCleanScore())
        );
        pq.addAll(cache.allValues());
        List<LocationStats> out = new ArrayList<>();
        while (!pq.isEmpty() && out.size() < limit) {
            out.add(pq.poll());
        }
        return out;
    }

    public List<LocationStats> topSolar(int limit) {
        return cache.allValues().stream()
            .sorted((a, b) -> Double.compare(b.getSolarScore(), a.getSolarScore()))
            .limit(limit)
            .collect(Collectors.toList());
    }

    public List<LocationStats> topWind(int limit) {
        return cache.allValues().stream()
            .sorted((a, b) -> Double.compare(b.getWindScore(), a.getWindScore()))
            .limit(limit)
            .collect(Collectors.toList());
    }

    public List<LocationStats> topHybrid(int limit) {
        return cache.allValues().stream()
            .sorted((a, b) -> Double.compare(
                (b.getSolarScore() + b.getWindScore()) / 2.0,
                (a.getSolarScore() + a.getWindScore()) / 2.0))
            .limit(limit)
            .collect(Collectors.toList());
    }

    /** Best single location for "find green charging" given optional location filter. */
    public Optional<LocationStats> bestForChargingNow(Double userLat, Double userLng, double maxDistanceKm) {
        List<LocationStats> ranked = rankByCleanScore(50);
        if (ranked.isEmpty()) return Optional.empty();
        if (userLat == null || userLng == null || maxDistanceKm <= 0)
            return Optional.of(ranked.get(0));

        return ranked.stream()
            .filter(s -> haversineKm(userLat, userLng, s.getLat(), s.getLng()) <= maxDistanceKm)
            .findFirst()
            .or(()-> Optional.of(ranked.get(0)));
    }

    private static double haversineKm(double lat1, double lng1, double lat2, double lng2) {
        double R = 6371;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat/2)*Math.sin(dLat/2) +
            Math.cos(Math.toRadians(lat1))*Math.cos(Math.toRadians(lat2))*Math.sin(dLng/2)*Math.sin(dLng/2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        return R * c;
    }
}
