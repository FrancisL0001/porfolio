from datetime import datetime
from typing import Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.schemas.common import Bullets, Line, Month, MonthIn, OptionalLine, Tech, check_dates_ordered


class ExperienceOut(BaseModel):
    """Public view of an experience. Internal fields (published, timestamps) are deliberately absent."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    organization: str
    role: str
    location: str | None
    start: Month = Field(validation_alias="start_date")
    end: Month | None = Field(validation_alias="end_date")
    bullets: list[str]
    tech: list[str]


class ExperienceIn(BaseModel):
    """Admin create/replace body. Mirrors the column limits so bad input is a 422, never a DB error."""

    model_config = ConfigDict(extra="forbid")

    organization: Line(120)
    role: Line(120)
    location: OptionalLine(120) = None
    start: MonthIn
    end: MonthIn | None = None
    bullets: Bullets = []
    tech: Tech = []
    published: bool

    @model_validator(mode="after")
    def _dates(self) -> Self:
        check_dates_ordered(self.start, self.end)
        return self

    def columns(self) -> dict[str, object]:
        data = self.model_dump(exclude={"start", "end"})
        return {**data, "start_date": self.start, "end_date": self.end}


class ExperienceAdminOut(ExperienceOut):
    published: bool
    created_at: datetime
    updated_at: datetime
