from datetime import datetime
from typing import Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.schemas.common import (
    Bullets,
    HttpUrl,
    ImageSrc,
    Line,
    Month,
    MonthIn,
    OptionalLine,
    Tech,
    check_dates_ordered,
)


class ProjectOut(BaseModel):
    """Public view of a project. Internal fields (published, position, timestamps) are deliberately absent."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    summary: str
    bullets: list[str]
    tech: list[str]
    repo_url: str | None
    demo_url: str | None
    image_url: str | None
    image_alt: str | None
    start: Month | None = Field(validation_alias="start_date")
    end: Month | None = Field(validation_alias="end_date")


class ProjectIn(BaseModel):
    """Admin create/replace body. Order is set separately (PUT /projects/order), so no `position` here."""

    model_config = ConfigDict(extra="forbid")

    title: Line(120)
    summary: Line(280)
    bullets: Bullets = []
    tech: Tech = []
    repo_url: HttpUrl = None
    demo_url: HttpUrl = None
    image_url: ImageSrc = None
    image_alt: OptionalLine(200) = None
    start: MonthIn | None = None
    end: MonthIn | None = None
    published: bool

    @model_validator(mode="after")
    def _consistent(self) -> Self:
        check_dates_ordered(self.start, self.end)
        if self.image_url and not self.image_alt:
            raise ValueError("an image needs alt text")
        return self

    def columns(self) -> dict[str, object]:
        data = self.model_dump(exclude={"start", "end"})
        return {**data, "start_date": self.start, "end_date": self.end}


class ProjectAdminOut(ProjectOut):
    position: int
    published: bool
    created_at: datetime
    updated_at: datetime


class ProjectOrder(BaseModel):
    """Every project id exactly once, in the new display order."""

    model_config = ConfigDict(extra="forbid")

    ids: list[int]
