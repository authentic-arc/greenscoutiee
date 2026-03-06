"""
Charging estimation model.
energy_needed = (target% - current%) * capacity_Wh / 100
time_required_min = energy_needed / (charger_power_W * efficiency) * 60
Estimated charge gained in a given window = min(charge_possible, target - current).
"""

from dataclasses import dataclass


@dataclass
class ScooterConfig:
    battery_capacity_wh: float = 250.0
    charger_power_w: float = 100.0
    charging_efficiency: float = 0.9


def estimate_charging(
    current_battery_pct: float,
    target_battery_pct: float = 100.0,
    max_charge_minutes: float | None = None,
    config: ScooterConfig | None = None,
) -> tuple[float, float, bool]:
    """
    Returns: (minutes_to_full, estimated_charge_gained_pct, can_reach_target_in_window)
    """
    cfg = config or ScooterConfig()
    energy_needed_wh = (target_battery_pct - current_battery_pct) / 100.0 * cfg.battery_capacity_wh

    if energy_needed_wh <= 0:
        return 0.0, 0.0, True

    effective_power_w = cfg.charger_power_w * cfg.charging_efficiency
    minutes_to_full = (energy_needed_wh / effective_power_w) * 60.0

    actual_minutes = min(minutes_to_full, max_charge_minutes) if max_charge_minutes and max_charge_minutes > 0 else minutes_to_full
    charge_gained_pct = (effective_power_w * (actual_minutes / 60.0)) / cfg.battery_capacity_wh * 100.0
    charge_gained_pct = min(charge_gained_pct, target_battery_pct - current_battery_pct)

    can_reach = max_charge_minutes is None or minutes_to_full <= max_charge_minutes
    return minutes_to_full, charge_gained_pct, can_reach


if __name__ == "__main__":
    mins, gained, ok = estimate_charging(35, 100, 120)
    print(f"From 35% to 100%: {mins:.0f} min to full, +{gained:.1f}% in window, can_reach={ok}")
