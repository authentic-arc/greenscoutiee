package com.greencharge.scout.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "scout_readings", indexes = {
    @Index(name = "idx_location_ts", columnList = "locationId,timestamp"),
    @Index(name = "idx_device_ts", columnList = "deviceId,timestamp")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScoutReading {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String deviceId;
    private String locationId;
    private Instant timestamp;

    private double meanWindMps;
    private double windStd;
    private double meanLux;
    private double tempC;
    private double humidity;
    private double solarScore;
    private double windScore;
    private double confidence;

    /** Clean energy availability 0-100, computed from solar/wind + decay + turbulence */
    private double cleanScore;
}
