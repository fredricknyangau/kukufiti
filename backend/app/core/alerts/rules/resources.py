from typing import Any, Dict, Optional
from app.core.alerts.base import AlertResult, AlertRule, AlertSeverity

class LowFeedAlert(AlertRule):
    """Alert when feed level is low or empty"""
    @property
    def rule_name(self) -> str:
        return "low_feed"

    @property
    def alert_type(self) -> str:
        return "feed"

    def evaluate(self, context: Dict[str, Any]) -> Optional[AlertResult]:
        feed_level = context.get("feed_level")
        if feed_level == "empty":
            return AlertResult(
                should_alert=True,
                severity=AlertSeverity.CRITICAL,
                title="Feed Supply Empty",
                message="Feed supply is empty. Refill immediately.",
                metadata={"feed_level": feed_level},
            )
        if feed_level == "low":
            return AlertResult(
                should_alert=True,
                severity=AlertSeverity.WARNING,
                title="Feed Supply Low",
                message="Feed supply is running low.",
                metadata={"feed_level": feed_level},
            )
        return None

class LowWaterAlert(AlertRule):
    """Alert when water level is low or empty"""
    @property
    def rule_name(self) -> str:
        return "low_water"

    @property
    def alert_type(self) -> str:
        return "water"

    def evaluate(self, context: Dict[str, Any]) -> Optional[AlertResult]:
        water_level = context.get("water_level")
        if water_level == "empty":
            return AlertResult(
                should_alert=True,
                severity=AlertSeverity.CRITICAL,
                title="Water Supply Empty",
                message="Water supply is empty. Refill immediately.",
                metadata={"water_level": water_level},
            )
        if water_level == "low":
            return AlertResult(
                should_alert=True,
                severity=AlertSeverity.WARNING,
                title="Water Supply Low",
                message="Water supply is running low.",
                metadata={"water_level": water_level},
            )
        return None
