import json
from datetime import date
from typing import Any, Dict, Optional
from app.core.alerts.base import AlertResult, AlertRule, AlertSeverity

class HighMortalityAlert(AlertRule):
    """Alert when mortality rate exceeds acceptable threshold"""
    MAX_MORTALITY_RATE_WEEK_1 = 1.0
    MAX_MORTALITY_RATE_OVERALL = 5.0

    @property
    def rule_name(self) -> str:
        return "high_mortality"

    @property
    def alert_type(self) -> str:
        return "mortality"

    def evaluate(self, context: Dict[str, Any]) -> Optional[AlertResult]:
        mortality_rate = context.get("mortality_rate_percent")
        days_old = context.get("days_old", 0)
        total_deaths = context.get("total_deaths", 0)

        if mortality_rate is None:
            return None

        if days_old <= 7 and mortality_rate > self.MAX_MORTALITY_RATE_WEEK_1:
            return AlertResult(
                should_alert=True,
                severity=AlertSeverity.CRITICAL,
                title="High Mortality in Week 1",
                message=f"Mortality rate is {mortality_rate}%, exceeding {self.MAX_MORTALITY_RATE_WEEK_1}% threshold.",
                metadata={
                    "mortality_rate": mortality_rate,
                    "threshold": self.MAX_MORTALITY_RATE_WEEK_1,
                    "total_deaths": total_deaths,
                    "days_old": days_old,
                },
            )

        if mortality_rate > self.MAX_MORTALITY_RATE_OVERALL:
            severity = AlertSeverity.CRITICAL if mortality_rate > 8.0 else AlertSeverity.WARNING
            return AlertResult(
                should_alert=True,
                severity=severity,
                title="High Overall Mortality",
                message=f"Mortality rate is {mortality_rate}%, exceeding {self.MAX_MORTALITY_RATE_OVERALL}% threshold.",
                metadata={
                    "mortality_rate": mortality_rate,
                    "threshold": self.MAX_MORTALITY_RATE_OVERALL,
                    "total_deaths": total_deaths,
                },
            )
        return None

class StressedChicksAlert(AlertRule):
    """Alert when chick behavior indicates stress"""
    @property
    def rule_name(self) -> str:
        return "stressed_chicks"

    @property
    def alert_type(self) -> str:
        return "behavior"

    def evaluate(self, context: Dict[str, Any]) -> Optional[AlertResult]:
        behavior = context.get("chick_behavior")
        temperature = context.get("temperature_celsius")

        if behavior == "huddling":
            return AlertResult(
                should_alert=True,
                severity=AlertSeverity.WARNING,
                title="Chicks Huddling Together",
                message=f"Chicks are huddling. Current temperature: {temperature}°C.",
                metadata={"behavior": behavior, "temperature": temperature},
            )

        if behavior == "panting":
            return AlertResult(
                should_alert=True,
                severity=AlertSeverity.WARNING,
                title="Chicks Panting",
                message=f"Chicks are panting. Current temperature: {temperature}°C.",
                metadata={"behavior": behavior, "temperature": temperature},
            )

        if behavior == "lethargic":
            return AlertResult(
                should_alert=True,
                severity=AlertSeverity.CRITICAL,
                title="Lethargic Chicks",
                message="Chicks appear lethargic. This may indicate illness or poor nutrition.",
                metadata={"behavior": behavior},
            )
        return None

class VaccinationDueAlert(AlertRule):
    """Alert when vaccination is due or overdue"""
    @property
    def rule_name(self) -> str:
        return "vaccination_due"

    @property
    def alert_type(self) -> str:
        return "vaccination"

    def evaluate(self, context: Dict[str, Any]) -> Optional[AlertResult]:
        next_due_date = context.get("next_vaccination_due_date")
        vaccine_name = context.get("vaccine_name", "Unknown vaccine")

        if not next_due_date:
            return None

        today = date.today()
        days_until = (next_due_date - today).days

        if days_until < 0:
            return AlertResult(
                should_alert=True,
                severity=AlertSeverity.CRITICAL,
                title="Vaccination Overdue",
                message=f"{vaccine_name} vaccination was due on {next_due_date}.",
                metadata={
                    "vaccine_name": vaccine_name,
                    "due_date": str(next_due_date),
                    "days_overdue": abs(days_until),
                },
            )

        if days_until == 0:
            return AlertResult(
                should_alert=True,
                severity=AlertSeverity.WARNING,
                title="Vaccination Due Today",
                message=f"{vaccine_name} vaccination is due today.",
                metadata={"vaccine_name": vaccine_name, "due_date": str(next_due_date)},
            )

        if days_until <= 2:
            return AlertResult(
                should_alert=True,
                severity=AlertSeverity.INFO,
                title="Upcoming Vaccination",
                message=f"{vaccine_name} vaccination is due in {days_until} day(s) on {next_due_date}.",
                metadata={
                    "vaccine_name": vaccine_name,
                    "due_date": str(next_due_date),
                    "days_until": days_until,
                },
            )
        return None
