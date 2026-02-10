from fastapi.testclient import TestClient
from main import app
import os

client = TestClient(app)

def test_read_main():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {"message": "AI Academic Assistant Backend is running"}

# Mocking the DB interactions would be ideal, but for this integration test 
# we might hit the real DB if not careful. 
# For simplicity in this environment, we will assume the DB is running 
# and we are testing against it, or we should mock it.
# Since I cannot easily mock AsyncIOMotorClient with TestClient without more setup,
# I will write a script that uses `requests` against the running server 
# OR just rely on the fact that I can't easily run async tests with TestClient 
# without `pytest-asyncio` and proper event loop handling.

# Let's try to use `pytest` if available, but I didn't install `pytest` in requirements.
# I'll add pytest and httpx to requirements and install them.
