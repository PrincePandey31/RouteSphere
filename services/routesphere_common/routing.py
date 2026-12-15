from math import radians, sin, cos, asin, sqrt
from pydantic import BaseModel, ConfigDict, Field, model_validator

class Point(BaseModel):
    model_config = ConfigDict(extra='forbid', allow_inf_nan=False)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)

class Stop(Point):
    id: str = Field(min_length=1, max_length=64)
    weightKg: float = Field(gt=0, le=100000)
    earliestMinute: int = Field(ge=0, le=10080)
    latestMinute: int = Field(ge=0, le=10080)
    serviceMinutes: int = Field(default=5, ge=0, le=120)

    @model_validator(mode='after')
    def window(self):
        if self.earliestMinute > self.latestMinute:
            raise ValueError('Invalid delivery window')
        return self

class RouteInput(BaseModel):
    model_config = ConfigDict(extra='forbid', allow_inf_nan=False)
    depot: Point
    stops: list[Stop] = Field(min_length=1, max_length=30)
    capacityKg: float = Field(gt=0, le=100000)
    speedKmh: float = Field(ge=5, le=120)

    @model_validator(mode='after')
    def unique_stops(self):
        if len({s.id for s in self.stops}) != len(self.stops):
            raise ValueError('Duplicate stop IDs')
        return self

def distance(a: Point, b: Point) -> float:
    dlat, dlon = radians(b.latitude-a.latitude), radians(b.longitude-a.longitude)
    h = sin(dlat/2)**2 + cos(radians(a.latitude))*cos(radians(b.latitude))*sin(dlon/2)**2
    return 6371.0088 * 2 * asin(sqrt(min(1, max(0, h))))

def optimize(data: RouteInput):
    # Single vehicle, all cargo loaded at depot, no pickups. Greedy feasible-window heuristic.
    if sum(round(s.weightKg*1000) for s in data.stops) > round(data.capacityKg*1000):
        return {'feasible': False, 'reason': 'CAPACITY_EXCEEDED', 'stops': [], 'distanceKm': 0, 'durationMinutes': 0}
    remaining = list(data.stops)
    point, minute, total = data.depot, 0.0, 0.0
    planned = []
    while remaining:
        choices = []
        for stop in remaining:
            km = distance(point, stop)
            arrival = max(minute + km/data.speedKmh*60, stop.earliestMinute)
            if arrival <= stop.latestMinute:
                choices.append((stop.latestMinute, km, stop.id, arrival, stop))
        if not choices:
            return {'feasible': False, 'reason': 'NO_FEASIBLE_GREEDY_SEQUENCE', 'stops': [], 'distanceKm': 0, 'durationMinutes': 0}
        _, km, _, arrival, stop = min(choices)
        planned.append({'id':stop.id,'arrivalMinute':round(arrival,3),'legKm':round(km,3)})
        minute, total, point = arrival+stop.serviceMinutes, total+km, stop
        remaining.remove(stop)
    return {'feasible':True,'reason':None,'stops':planned,'distanceKm':round(total,3),'durationMinutes':round(minute,3)}
