from fastapi.testclient import TestClient
from routesphere_common.sandbox import app
client = TestClient(app)

def test_geocode():
    r=client.post('/preview',json={'operation':'geocode','value':'Indore'})
    assert r.status_code==200 and r.json()['sandbox'] and r.json()['latitude']==22.7196

def test_unknown_fixture():
    assert client.post('/preview',json={'operation':'geocode','value':'unknown'}).status_code==404

def test_deterministic_preview():
    for op in ('label','notification'):
        body={'operation':op,'value':'RS-DEMO-1'}
        a=client.post('/preview',json=body); b=client.post('/preview',json=body)
        assert a.status_code==200 and a.json()==b.json() and a.json()['status']=='PREVIEW_ONLY'

def test_invalid():
    assert client.post('/preview',json={'operation':'label','value':'https://bad.test'}).status_code==422
    assert client.post('/preview',json={'operation':'label','value':'ok','extra':1}).status_code==422

def test_provider_failures():
    for mode,status in [('throttle',429),('outage',503)]:
        assert client.post('/preview',json={'operation':'label','value':'ok','simulate':mode}).status_code==status
