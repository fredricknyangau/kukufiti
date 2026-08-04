import asyncio
from logging.config import fileConfig

from sqlalchemy import pool
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import async_engine_from_config

from alembic import context

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import settings
from app.db.base import Base
# Import models to ensure they are registered in metadata
from app.models.user import User
from app.models.flock import Flock
from app.models.daily_check import DailyCheck
from app.models.events import MortalityEvent, FeedConsumptionEvent, VaccinationEvent, WeightMeasurementEvent
from app.models.alert import Alert
from app.models.health import VetConsultation
from app.models.market import MarketPrice
from app.models.subscription import Subscription
from app.models.people import Employee, Supplier, Customer
from app.models.inventory import InventoryItem
from app.models.finance import Expenditure, Sale
from app.models.inventory_history import InventoryHistory
from app.models.community import CommunityCategory, CommunityPost, CommunityComment, CommunityLike
from app.models.api_key import ApiKey
from app.models.audit import AuditLog
from app.models.biosecurity import BiosecurityCheck
from app.models.config import SystemConfig
from app.models.farm import Farm
from app.models.farm_member import FarmMember
from app.models.resource import Resource
from app.models.scheduled_task import ScheduledTask
from app.models.user_setting import UserSetting

config = context.config

# Interpret the config file for Python logging.
# This line sets up loggers basically.
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Set the SQLAlchemy URL from settings
config.set_main_option("sqlalchemy.url", settings.ASYNC_DATABASE_URL)

target_metadata = Base.metadata

def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode.

    This configures the context with just a URL
    and not an Engine, though an Engine is acceptable
    here as well.  By skipping the Engine creation
    we don't even need a DBAPI to be available.

    Calls to context.execute() here emit the given string to the
    script output.

    """
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection: Connection) -> None:
    context.configure(connection=connection, target_metadata=target_metadata)

    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    """Create engine directly from settings to avoid alembic.ini URL conflicts."""
    from sqlalchemy.ext.asyncio import create_async_engine

    connectable = create_async_engine(
        settings.ASYNC_DATABASE_URL,
        connect_args=settings.ASYNC_CONNECT_ARGS,
        poolclass=pool.NullPool,
    )

    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)

    await connectable.dispose()



def run_migrations_online() -> None:
    """Run migrations in 'online' mode."""

    asyncio.run(run_async_migrations())


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
