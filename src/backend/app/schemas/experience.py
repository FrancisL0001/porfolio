from datetime import date

from pydantic import BaseModel, ConfigDict, Field, field_serializer


class ExperienceOut(BaseModel):
    """Public view of an experience. Internal fields (published, timestamps) are deliberately absent."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    organization: str
    role: str
    location: str | None
    start: date = Field(validation_alias="start_date")
    end: date | None = Field(validation_alias="end_date")
    bullets: list[str]
    tech: list[str]

    @field_serializer("start", "end")
    def _as_month(self, value: date | None) -> str | None:
        return value.strftime("%Y-%m") if value else None
