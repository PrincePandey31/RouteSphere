from pathlib import Path
from importlib.util import spec_from_file_location, module_from_spec
import pytest
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[2]

@pytest.fixture(params=["route", "tracking", "ai"])
def service(request):
    name = request.param
    spec = spec_from_file_location(f"{name}_app", ROOT / "services" / f"{name}-service" / "app.py")
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return name, TestClient(module.app)

def test_health(service):
    name, client = service
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status":"ok", "service":name, "phase":1, "capabilities_enabled":False}
    assert response.headers["x-request-id"]

def test_ready(service):
    _, client = service
    assert client.get("/ready").json()["status"] == "ready"

def test_unimplemented(service):
    _, client = service
    assert client.post("/api/v1/optimize", json={}).status_code == 404

def test_openapi(service):
    _, client = service
    assert "/health" in client.get("/openapi.json").json()["paths"]
