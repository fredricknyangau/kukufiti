from sqlalchemy import JSON, Column, String, Text
from app.db.base import Base, TimestampMixin, UUIDMixin

class Role(Base, UUIDMixin, TimestampMixin):
    """
    Custom roles for administrative and operational governance.
    Stores a mapping of permission keys to boolean values.
    """
    __tablename__ = "roles"

    name = Column(String(100), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)
    permissions = Column(JSON, default={}, nullable=False)

    def __repr__(self):
        return f"<Role(name='{self.name}')>"
