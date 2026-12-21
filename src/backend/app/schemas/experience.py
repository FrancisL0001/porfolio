from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import Month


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
