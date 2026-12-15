from datetime import datetime, timezone, timedelta
from pydantic import BaseModel, ConfigDict, Field, field_validator
from .routing import Point, distance

class GpsInput(Point):
    eventKey: str = Field(pattern=r'^[A-Za-z0-9_.:-]{1,100}$')
    observedAt: datetime

    @field_validator('observedAt')
    @classmethod
    def validate_time(cls, value):
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError('Timestamp must include timezone')
        if value > datetime.now(timezone.utc) + timedelta(minutes=5):
            raise ValueError('Future GPS event')
        return value.astimezone(timezone.utc).replace(microsecond=(value.microsecond//1000)*1000)

class EtaInput(BaseModel):
    model_config = ConfigDict(extra='forbid',allow_inf_nan=False)
    position: Point
    destination: Point
    speedKmh: float = Field(ge=5,le=120)

def eta(data: EtaInput):
    km = distance(data.position,data.destination)
    return {'distanceKm':round(km,3),'etaMinutes':round(km/data.speedKmh*60,3),'method':'straight-line-constant-speed'}
