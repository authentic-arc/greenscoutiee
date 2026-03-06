package com.greencharge.scout.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.time.Instant;

@Data
public class ScoutPayload {

    @NotBlank
    @JsonProperty("device_id")
    private String deviceId;

    @NotBlank
    @JsonProperty("location_id")
    private String locationId;

    @NotNull
    @JsonProperty("timestamp")
    private String timestamp; // ISO8601

    @JsonProperty("mean_wind_mps")
    private double meanWindMps;

    @JsonProperty("wind_std")
    private double windStd;

    @JsonProperty("mean_lux")
    private double meanLux;

    @JsonProperty("temp_c")
    private double tempC;

    @JsonProperty("humidity")
    private double humidity;

    @DecimalMin("0") @DecimalMax("1")
    @JsonProperty("solar_score")
    private double solarScore;

    @DecimalMin("0") @DecimalMax("1")
    @JsonProperty("wind_score")
    private double windScore;

    @DecimalMin("0") @DecimalMax("1")
    @JsonProperty("confidence")
    private double confidence;
}
