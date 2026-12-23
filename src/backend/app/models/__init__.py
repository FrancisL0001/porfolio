"""Importing this package registers every model on Base.metadata (needed by Alembic and tests)."""

from app.models.admin_session import AdminSession
from app.models.base import Base
from app.models.education import Education
from app.models.experience import Experience
from app.models.message import Message
from app.models.project import Project

__all__ = ["AdminSession", "Base", "Education", "Experience", "Message", "Project"]
