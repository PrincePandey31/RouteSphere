from hashlib import sha256
from typing import Literal
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field

app = FastAPI(title="RouteSphere sandbox integrations")
PLACES = {"indore": (22.7196, 75.8577), "bhopal": (23.2599, 77.4126), "ujjain": (23.1765, 75.7885)}
class Request(BaseModel):
    model_config = ConfigDict(extra="forbid")
    operation: Literal["geocode", "label", "notification"]
    value: str = Field(min_length=1, max_length=80, pattern=r"^[A-Za-z0-9 _-]+$")
    simulate: Literal["ok", "throttle", "outage"] = "ok"

@app.get("/ready")
def ready():
    return {"status": "ready", "mode": "sandbox"}

@app.post("/preview")
def preview(body: Request):
    if body.simulate == "throttle":
        raise HTTPException(429, "SANDBOX_THROTTLED", headers={"Retry-After": "2"})
    if body.simulate == "outage":
        raise HTTPException(503, "SANDBOX_UNAVAILABLE")
    result = {"sandbox": True, "operation": body.operation}
    if body.operation == "geocode":
        place = PLACES.get(body.value.strip().lower())
        if not place:
            raise HTTPException(404, "UNKNOWN_FIXTURE")
        return {**result, "latitude": place[0], "longitude": place[1]}
    ref = sha256(f"{body.operation}:{body.value}".encode()).hexdigest()[:20]
    return {**result, "reference": ref, "status": "PREVIEW_ONLY"}
