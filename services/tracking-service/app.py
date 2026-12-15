from routesphere_common.foundation import create_app

from routesphere_common.tracking import GpsInput, EtaInput, eta

app = create_app("tracking")

@app.post('/internal/gps/validate')
def validate(data: GpsInput):
    return data

@app.post('/internal/eta')
def estimate(data: EtaInput):
    return eta(data)
