from fastapi import FastAPI

app = FastAPI()

@app.get("/")
def root():
    return {"message": "Dayflow HRMS Backend Running"}