from fastapi import FastAPI
from app.routes.auth_routes import router

app = FastAPI(
    title="Dayflow HRMS API"
)

app.include_router(router)

@app.get("/")
def root():
    return {
        "message": "Dayflow HRMS Backend Running"
    }