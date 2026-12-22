from pydantic import BaseModel, ConfigDict, Field

# Bounds the work an attacker can hand to the hasher; far above any real password.
PASSWORD_MAX = 1024


class LoginIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    # Not stripped: whitespace can be part of a password.
    password: str = Field(min_length=1, max_length=PASSWORD_MAX)
