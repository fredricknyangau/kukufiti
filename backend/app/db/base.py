import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, MetaData, func, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import DeclarativeBase, declared_attr, mapped_column

# Constraint naming convention.
# Alembic uses these to generate deterministic, readable constraint names
# in migrations instead of Postgres auto-generated names like "fk_1a2b3c".
convention = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}

metadata = MetaData(naming_convention=convention)


class Base(DeclarativeBase):
    metadata = metadata


class TimestampMixin:
    """Adds created_at and updated_at columns to any model."""

    @declared_attr
    def created_at(cls):
        return mapped_column(
            DateTime(timezone=True),
            server_default=func.now(),  # DB-level default — applies even for raw SQL inserts
            nullable=False,
            index=True,                 # useful for sorting/filtering by creation time
        )

    @declared_attr
    def updated_at(cls):
        return mapped_column(
            DateTime(timezone=True),
            server_default=func.now(),
            onupdate=lambda: datetime.now(timezone.utc),
            nullable=False,
            # No index — updated_at changes on every write, index would be
            # rebuilt constantly with no meaningful query benefit
        )


class UUIDMixin:
    """Adds a UUID primary key to any model."""

    @declared_attr
    def id(cls):
        return mapped_column(
            UUID(as_uuid=True),
            primary_key=True,
            server_default=text("gen_random_uuid()"),  # DB-level default
            default=uuid.uuid4,                        # Python-level for ORM inserts before flush
        )