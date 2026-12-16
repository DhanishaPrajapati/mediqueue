import uvicorn

if __name__ == "__main__":
    print("==================================================")
    print(" Starting MediQueue AI Test Extraction Microservice")
    print(" URL: http://127.0.0.1:8000")
    print(" Health: http://127.0.0.1:8000/health")
    print(" Docs: http://127.0.0.1:8000/docs")
    print("==================================================")
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=False)
