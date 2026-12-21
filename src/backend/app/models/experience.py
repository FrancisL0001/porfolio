from datetime import date, datetime

from sqlalchemy import JSON, CheckConstraint, DateTime, String, func, true
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class Experience(Base):
    """A role on the timeline. Dates have month precision: stored as the 1st of the month."""

    __tablename__ = "experiences"
    __table_args__ = (
        CheckConstraint("end_date IS NULL OR end_date >= start_date", name="ck_experiences_dates_ordered"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    organization: Mapped[str] = mapped_column(String(120))
    role: Mapped[str] = mapped_column(String(120))
    location: Mapped[str | None] = mapped_column(String(120))
    start_date: Mapped[date]
    end_date: Mapped[date | None]  # None = ongoing
    bullets: Mapped[list[str]] = mapped_column(JSON, default=list)
    tech: Mapped[list[str]] = mapped_column(JSON, default=list)
    published: Mapped[bool] = mapped_column(default=True, server_default=true())
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
