from typing import Any, Dict, Optional
from app.core.alerts.base import AlertResult, AlertRule, AlertSeverity

class LowTemperatureAlert(AlertRule):
    """Alert when brooding temperature is too low"""
    MIN_TEMP_WEEK_1 = 32.0
    MIN_TEMP_WEEK_2 = 29.3
    MIN_TEMP_WEEK_3 = 26.6
    MIN_TEMP_WEEK_4_PLUS = 24.0

    @property
    def rule_name(self) -> str:
        return "low_temperature"

    @property
    def alert_type(self) -> str:
        return "temperature"

    def evaluate(self, context: Dict[str, Any]) -> Optional[AlertResult]:
        temperature = context.get("temperature_celsius")
        days_old = context.get("days_old", 0)

        if temperature is None:
            return None

        if days_old <= 7:
            min_temp = self.MIN_TEMP_WEEK_1
            week = "week 1"
        elif days_old <= 14:
            min_temp = self.MIN_TEMP_WEEK_2
            week = "week 2"
        elif days_old <= 21:
            min_temp = self.MIN_TEMP_WEEK_3
            week = "week 3"
        else:
            min_temp = self.MIN_TEMP_WEEK_4_PLUS
            week = "week 4+"

        if temperature < min_temp:
            return AlertResult(
                should_alert=True,
                severity=AlertSeverity.CRITICAL,
                title="Temperature Too Low",
                message=f"Temperature is {temperature}°C, below minimum of {min_temp}°C for {week}.",
                metadata={
                    "current_temp": float(temperature),
                    "minimum_temp": min_temp,
                    "days_old": days_old,
                },
            )
        return None

class HighTemperatureAlert(AlertRule):
    """Alert when brooding temperature is too high"""
    MAX_TEMP = 38.0

    @property
    def rule_name(self) -> str:
        return "high_temperature"

    @property
    def alert_type(self) -> str:
        return "temperature"

    def evaluate(self, context: Dict[str, Any]) -> Optional[AlertResult]:
        temperature = context.get("temperature_celsius")
        if temperature is None:
            return None

        if temperature > self.MAX_TEMP:
            return AlertResult(
                should_alert=True,
                severity=AlertSeverity.CRITICAL,
                title="Temperature Too High",
                message=f"Temperature is {temperature}°C, above maximum of {self.MAX_TEMP}°C.",
                metadata={
                    "current_temp": float(temperature),
                    "maximum_temp": self.MAX_TEMP,
                },
            )
        return None
