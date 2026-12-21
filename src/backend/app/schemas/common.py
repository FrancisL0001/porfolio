from datetime import date
from typing import Annotated

from pydantic import PlainSerializer

# Month-precision date: stored as the 1st of the month, sent over the API as "YYYY-MM".
Month = Annotated[date, PlainSerializer(lambda d: d.strftime("%Y-%m"), return_type=str)]
