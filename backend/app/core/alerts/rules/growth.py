from typing import Any, Dict, Optional
from app.core.alerts.base import AlertResult, AlertRule, AlertSeverity

class PoorGrowthAlert(AlertRule):
    """Alert when weight gain is below expected"""
    EXPECTED_WEIGHT_DAY_7 = 180

    @property
    def rule_name(self) -> str:
        return "poor_growth"

    @property
    def alert_type(self) -> str:
        return "growth"

    def evaluate(self, context: Dict[str, Any]) -> Optional[AlertResult]:
        days_old = context.get("days_old")
        average_weight = context.get("average_weight_grams")

        if not days_old or not average_weight:
            return None

        if days_old == 7 and average_weight < self.EXPECTED_WEIGHT_DAY_7:
            deficit = self.EXPECTED_WEIGHT_DAY_7 - average_weight
            return AlertResult(
                should_alert=True,
                severity=AlertSeverity.WARNING,
                title="Below Expected Weight at Day 7",
                message=f"Average weight is {average_weight}g, below expected {self.EXPECTED_WEIGHT_DAY_7}g.",
                metadata={
                    "actual_weight": float(average_weight),
                    "expected_weight": self.EXPECTED_WEIGHT_DAY_7,
                    "deficit": float(deficit),
                    "days_old": days_old,
                },
            )
        return None
