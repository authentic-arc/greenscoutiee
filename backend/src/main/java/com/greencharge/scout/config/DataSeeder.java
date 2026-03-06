package com.greencharge.scout.config;

import com.greencharge.scout.service.LocationStatsCache;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;

/**
 * Seeds dummy Scout-style location data for demo (no hardware required).
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DataSeeder {

    private final LocationStatsCache cache;

    @EventListener(ApplicationReadyEvent.class)
    public void seed() {
        List<DummyLocation> locations = List.of(
            new DummyLocation("price_center_outlet_3", "Price Center – Outlet 3", 32.8814, -117.2340, 0.72, 0.45, true),
            new DummyLocation("warren_mall_north", "Warren Mall North", 32.8820, -117.2335, 0.55, 0.78, true),
            new DummyLocation("geisel_west_1", "Geisel Library West 1", 32.8810, -117.2380, 0.88, 0.30, false),
            new DummyLocation("rimac_plaza", "RIMAC Plaza", 32.8795, -117.2360, 0.65, 0.52, true),
            new DummyLocation("library_walk_2", "Library Walk Outlet 2", 32.8805, -117.2355, 0.70, 0.40, false),
            new DummyLocation("student_center_main", "Student Center Main", 32.8825, -117.2345, 0.48, 0.82, true),
            new DummyLocation("hopkins_loading", "Hopkins Loading Zone", 32.8788, -117.2390, 0.82, 0.35, false),
            new DummyLocation("revelle_plaza", "Revelle Plaza", 32.8830, -117.2320, 0.60, 0.65, true),
            new DummyLocation("marshall_lower", "Marshall Lower Campus", 32.8775, -117.2370, 0.75, 0.42, false),
            new DummyLocation("sixth_college_hub", "Sixth College Hub", 32.8840, -117.2310, 0.52, 0.70, true),
            new DummyLocation("seventh_college_hub", "Seventh College", 32.879, -117.252, 0.68, 0.58, true),
            new DummyLocation("seventh_college_plaza", "Seventh College – Plaza (near Gliderport)", 32.8792, -117.2515, 0.72, 0.62, true),
            new DummyLocation("gliderport_view_outlet", "Torrey Pines Gliderport View Outlet", 32.8786, -117.2525, 0.78, 0.65, false)
        );

        Instant now = Instant.now();
        for (DummyLocation d : locations) {
            double clean = Math.max(d.solar * 1.1, d.wind) * 100 * 0.92;
            clean = Math.min(100, Math.max(0, clean));

            LocationStatsCache.LocationStats stats = new LocationStatsCache.LocationStats(
                d.id, d.name, d.lat, d.lng
            );
            stats.setCleanScore(clean);
            stats.setSolarScore(d.solar * 100);
            stats.setWindScore(d.wind * 100);
            stats.setConfidence(85 + Math.random() * 10);
            stats.setLastUpdated(now);
            stats.setPrimarySource(d.solar >= d.wind ? "solar" : "wind");
            stats.setBestWindow(d.solar >= d.wind ? "12:00–16:00" : "06:00–22:00");
            stats.setSmartOutlet(d.smartOutlet);
            stats.setDeviceId("SCOUT_" + String.format("%02d", (int)(Math.random() * 20) + 1));

            cache.put(d.id, stats);
        }
        log.info("Seeded {} dummy Scout locations", locations.size());
    }

    private record DummyLocation(String id, String name, double lat, double lng, double solar, double wind, boolean smartOutlet) {}
}
