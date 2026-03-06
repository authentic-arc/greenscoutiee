package com.greencharge.scout.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Notification scheduler: clean window soon, user-requested "Notify me", high-potential zone.
 * Supports push and in-app. For demo we store subscriptions; integrate Firebase/Web Push in production.
 */
@Service
@Slf4j
public class NotificationScheduler {

    private final Map<String, Set<NotificationSubscription>> subscriptions = new ConcurrentHashMap<>();

    public static class NotificationSubscription {
        public String userId;
        public String type;   // "clean_window" | "notify_me" | "high_potential"
        public String locationId;
        public String endpoint; // push endpoint or "in_app"
        public long createdAt;
    }

    public void subscribe(String userId, String type, String locationId, String endpoint) {
        subscriptions
            .computeIfAbsent(userId, k -> new HashSet<>())
            .add(createSub(userId, type, locationId, endpoint));
        log.info("Notification subscribed: userId={} type={} locationId={}", userId, type, locationId);
    }

    private NotificationSubscription createSub(String userId, String type, String locationId, String endpoint) {
        NotificationSubscription s = new NotificationSubscription();
        s.userId = userId;
        s.type = type;
        s.locationId = locationId;
        s.endpoint = endpoint != null ? endpoint : "in_app";
        s.createdAt = System.currentTimeMillis();
        return s;
    }

    public List<NotificationSubscription> getSubscriptions(String userId) {
        Set<NotificationSubscription> set = subscriptions.get(userId);
        return set == null ? List.of() : new ArrayList<>(set);
    }

    /** Called by a scheduled job or event when a clean window is opening (stub). */
    public void triggerCleanWindowSoon(String locationId) {
        log.debug("Would trigger clean window notifications for location {}", locationId);
    }
}
