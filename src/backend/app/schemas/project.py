from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import Month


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
