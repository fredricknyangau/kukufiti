from .environment import LowTemperatureAlert, HighTemperatureAlert
from .health import HighMortalityAlert, StressedChicksAlert, VaccinationDueAlert
from .resources import LowFeedAlert, LowWaterAlert
from .growth import PoorGrowthAlert

ALL_RULES = [
    LowTemperatureAlert(),
    HighTemperatureAlert(),
    HighMortalityAlert(),
    StressedChicksAlert(),
    VaccinationDueAlert(),
    LowFeedAlert(),
    LowWaterAlert(),
    PoorGrowthAlert(),
]
