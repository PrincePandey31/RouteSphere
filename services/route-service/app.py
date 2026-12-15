from routesphere_common.foundation import create_app

from routesphere_common.routing import RouteInput, optimize

app = create_app("route")

@app.post('/internal/optimize')
def plan(data: RouteInput):
    return optimize(data)
