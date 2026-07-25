from fastapi import APIRouter

from app.api.v1.routes import (
    auth,
    health,
    invoices,
    meter_readings,
    people,
    properties,
    rooms,
    tenancies,
)

api_router = APIRouter()
api_router.include_router(auth.router, tags=["auth"])
api_router.include_router(health.router, tags=["health"])
api_router.include_router(invoices.router, tags=["invoices"])
api_router.include_router(meter_readings.router, tags=["meter-readings"])
api_router.include_router(people.router, tags=["people"])
api_router.include_router(properties.router, tags=["properties"])
api_router.include_router(rooms.router, tags=["rooms"])
api_router.include_router(tenancies.router, tags=["tenancies"])
