package com.greencharge.scout.service;

import lombok.Data;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Charging estimation: time_required = energy_needed / (charger_power * efficiency).
 * Estimated charge gained reflects user's available window.
 */
@Service
public class ChargingEstimationService {

    @Value("${scooter.battery-capacity-wh:250}")
    private double batteryCapacityWh;

    @Value("${scooter.charger-power-w:100}")
    private double chargerPowerW;

    @Value("${scooter.charging-efficiency:0.9}")
    private double chargingEfficiency;

    @Data
    public static class ChargingEstimate {
        private double minutesToFull;
        private double estimatedChargeGainedPct;
        private double energyNeededWh;
        private boolean canReachTargetInWindow;
    }

    /** Target is 100% by default; pass needByMinutes = available charging minutes. */
    public ChargingEstimate estimate(double currentBatteryPct, double targetBatteryPct, Double maxChargeMinutes) {
        double energyNeededWh = (targetBatteryPct - currentBatteryPct) / 100.0 * batteryCapacityWh;
        if (energyNeededWh <= 0) {
            ChargingEstimate e = new ChargingEstimate();
            e.setMinutesToFull(0);
            e.setEstimatedChargeGainedPct(0);
            e.setEnergyNeededWh(0);
            e.setCanReachTargetInWindow(true);
            return e;
        }
        double effectivePowerW = chargerPowerW * chargingEfficiency;
        double minutesToFull = (energyNeededWh / effectivePowerW) * 60.0;

        double actualMinutes = maxChargeMinutes != null && maxChargeMinutes > 0
            ? Math.min(minutesToFull, maxChargeMinutes)
            : minutesToFull;

        double chargeGainedPct = (effectivePowerW * (actualMinutes / 60.0)) / batteryCapacityWh * 100.0;
        chargeGainedPct = Math.min(chargeGainedPct, targetBatteryPct - currentBatteryPct);

        ChargingEstimate e = new ChargingEstimate();
        e.setMinutesToFull(minutesToFull);
        e.setEstimatedChargeGainedPct(chargeGainedPct);
        e.setEnergyNeededWh(energyNeededWh);
        e.setCanReachTargetInWindow(maxChargeMinutes == null || minutesToFull <= maxChargeMinutes);
        return e;
    }
}
