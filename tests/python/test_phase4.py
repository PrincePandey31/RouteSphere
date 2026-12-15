from datetime import datetime, timezone, timedelta
from importlib.util import spec_from_file_location, module_from_spec
from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from routesphere_common.routing import Point, RouteInput, optimize, distance

ROOT=Path(__file__).resolve().parents[2]
def client(name):
    spec=spec_from_file_location(name+'_phase4', ROOT/'services'/f'{name}-service'/'app.py')
    module=module_from_spec(spec);spec.loader.exec_module(module)
    return TestClient(module.app)

def payload():
    return {'depot':{'latitude':0,'longitude':0},'capacityKg':100,'speedKmh':60,'stops':[
        {'id':'a','latitude':0,'longitude':0.01,'weightKg':40,'earliestMinute':10,'latestMinute':20,'serviceMinutes':5},
        {'id':'b','latitude':0,'longitude':0.02,'weightKg':60,'earliestMinute':0,'latestMinute':100,'serviceMinutes':0}]}

def test_distance():
    assert distance(Point(latitude=0,longitude=0),Point(latitude=0,longitude=1)) == pytest.approx(111.195,rel=1e-4)

def test_feasible_wait_and_service():
    result=optimize(RouteInput.model_validate(payload()))
    assert result['feasible'] and [s['id'] for s in result['stops']]==['a','b']
    assert result['stops'][0]['arrivalMinute']==10
    assert result['stops'][1]['arrivalMinute']>15

def test_capacity():
    data=payload();data['capacityKg']=99
    assert optimize(RouteInput.model_validate(data))['reason']=='CAPACITY_EXCEEDED'

def test_window():
    data=payload();data['stops'][0].update(earliestMinute=0,latestMinute=0)
    assert not optimize(RouteInput.model_validate(data))['feasible']

@pytest.mark.parametrize('change',['duplicate','coordinates','window','speed'])
def test_bad_route(change):
    data=payload()
    if change=='duplicate':data['stops'][1]['id']='a'
    if change=='coordinates':data['depot']['latitude']=91
    if change=='window':data['stops'][0]['latestMinute']=5
    if change=='speed':data['speedKmh']=0
    assert client('route').post('/internal/optimize',json=data).status_code==422

def test_route_http():
    response=client('route').post('/internal/optimize',json=payload())
    assert response.status_code==200 and response.json()['feasible']

def gps():return {'eventKey':'simulation-1','observedAt':'2020-01-01T12:00:00+05:30','latitude':22.7,'longitude':75.8}

def test_gps_normalizes_timezone():
    response=client('tracking').post('/internal/gps/validate',json=gps())
    assert response.status_code==200
    assert response.json()['observedAt']=='2020-01-01T06:30:00Z'

@pytest.mark.parametrize('change',['coordinates','future','naive','key'])
def test_bad_gps(change):
    data=gps()
    if change=='coordinates':data['longitude']=181
    if change=='future':data['observedAt']=(datetime.now(timezone.utc)+timedelta(hours=1)).isoformat()
    if change=='naive':data['observedAt']='2020-01-01T00:00:00'
    if change=='key':data['eventKey']='invalid space'
    assert client('tracking').post('/internal/gps/validate',json=data).status_code==422

def test_eta():
    r=client('tracking').post('/internal/eta',json={'position':{'latitude':0,'longitude':0},'destination':{'latitude':0,'longitude':1},'speedKmh':60})
    assert r.status_code==200 and r.json()['etaMinutes']==pytest.approx(111.195,rel=1e-4)
