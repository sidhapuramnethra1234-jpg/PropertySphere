from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel
import math

app = FastAPI(title="PropertySphere Analytics & Geospatial Service", version="1.0")

class AnalyticsRequest(BaseModel):
    total_units: int
    occupied_units: int
    total_property_value: float
    annual_rental_income: float
    outstanding_arrears: float
    maintenance_expenses: float

@app.get("/health")
def health_check():
    return {"status": "UP", "service": "PropertySphere-Analytics"}

@app.post("/api/v1/analytics/calculate")
def calculate_metrics(data: AnalyticsRequest):
    # Assessment 05: Occupancy, Rental Yield, Arrears & Net Yield calculation
    occupancy_rate = (data.occupied_units / data.total_units * 100) if data.total_units > 0 else 0.0
    gross_rental_yield = (data.annual_rental_income / data.total_property_value * 100) if data.total_property_value > 0 else 0.0
    net_rental_income = data.annual_rental_income - data.maintenance_expenses
    net_rental_yield = (net_rental_income / data.total_property_value * 100) if data.total_property_value > 0 else 0.0
    
    return {
        "success": True,
        "metrics": {
            "occupancy_rate_percent": round(occupancy_rate, 2),
            "gross_rental_yield_percent": round(gross_rental_yield, 2),
            "net_rental_yield_percent": round(net_rental_yield, 2),
            "total_arrears": data.outstanding_arrears,
            "net_annual_income": net_rental_income
        }
    }

@app.get("/api/v1/search/geospatial")
def geospatial_search(
    lat: float = Query(..., description="Target Latitude"),
    lon: float = Query(..., description="Target Longitude"),
    radius_km: float = Query(5.0, description="Search radius in kilometers")
):
    # Assessment 06: FastAPI Geospatial Search & Haversine distance approximation
    sample_properties = [
        {"property_id": "aaaa1111-aaaa-1111-aaaa-111111111111", "title": "Greenview Residency", "city": "Bengaluru", "latitude": 12.978400, "longitude": 77.640800}
    ]
    
    results = []
    for prop in sample_properties:
        # Haversine Formula calculation
        dlat = math.radians(prop["latitude"] - lat)
        dlon = math.radians(prop["longitude"] - lon)
        a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat)) * math.cos(math.radians(prop["latitude"])) * math.sin(dlon / 2)**2
        c = 2 * math.asin(math.sqrt(a))
        distance_km = 6371 * c
        
        if distance_km <= radius_km:
            prop_copy = prop.copy()
            prop_copy["distance_km"] = round(distance_km, 2)
            results.append(prop_copy)
            
    return {"success": True, "count": len(results), "data": results}