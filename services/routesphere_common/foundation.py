from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from uuid import uuid4

class Health(BaseModel):
    status: str
    service: str
    phase: int = 1
    capabilities_enabled: bool = False

def create_app(service: str) -> FastAPI:
    app = FastAPI(title=f"RouteSphere {service} service", version="0.1.0")

    @app.middleware("http")
    async def request_id(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Request-Id"] = str(uuid4())
        response.headers["Cache-Control"] = "no-store"
        return response

    @app.get("/health", response_model=Health)
    async def health():
        return Health(status="ok", service=service)

    @app.get("/ready", response_model=Health)
    async def ready():
        return Health(status="ready", service=service)

    @app.exception_handler(Exception)
    async def failure(_request: Request, _error: Exception):
        return JSONResponse(status_code=500, content={"error": {"code": "INTERNAL_ERROR"}})

    return app
