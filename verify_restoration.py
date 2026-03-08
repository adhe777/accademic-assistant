import requests
import json
import time

NODE_URL = "http://localhost:5000"
PYTHON_URL = "http://localhost:8000"

def test_restoration():
    print("--- Starting End-to-End Restoration Test ---")
    
    # 1. Test Python Microservice (OCR/AI)
    try:
        r = requests.get(PYTHON_URL + "/")
        print(f"Python Microservice Health: {r.status_code} - {r.json()}")
    except Exception as e:
        print(f"Python Microservice Connection Failed: {e}")
        return

    # 2. Test Node.js Backend (Core/Auth)
    try:
        r = requests.get(NODE_URL + "/auth/unapproved-users") # This should fail with 401 without token
        print(f"Node.js Backend Health (expected 401): {r.status_code}")
    except Exception as e:
        print(f"Node.js Backend Connection Failed: {e}")
        return

    # 3. Test Registration via Node.js
    reg_data = {
        "username": "tester3",
        "email": "tester3@example.com",
        "password": "password123",
        "role": "Admin",
        "full_name": "Test User 3"
    }
    # Note: Our Node.js /register uses multer/form-data. Let's send as JSON if handled, 
    # but the current implementation expects form-data for files. 
    # For testing without file:
    try:
        r = requests.post(NODE_URL + "/auth/register", data=reg_data)
        print(f"Registration Test: {r.status_code}")
        if r.status_code == 200:
            token_info = r.json()
            token = token_info.get("access_token")
            print("Successfully registered and got token.")
        else:
            print(f"Registration Failed: {r.text}")
            return
    except Exception as e:
        print(f"Registration Request Failed: {e}")
        return

    # 4. Test Login (Token) via Node.js
    login_data = {
        "username": "tester3@example.com",
        "password": "password123"
    }
    try:
        r = requests.post(NODE_URL + "/auth/token", json=login_data)
        print(f"Login Test: {r.status_code}")
        if r.status_code == 200:
            token = r.json().get("access_token")
            print("Login successful.")
        else:
            print(f"Login Failed: {r.text}")
            return
    except Exception as e:
        print(f"Login Request Failed: {e}")
        return

    # 5. Test AI Query via Node -> Python Proxy
    # We need to simulate a document existing for context, but for a simple proxy test,
    # we can try the /api/query route.
    headers = {"Authorization": f"Bearer {token}"}
    query_data = {
        "mode": "SYLLABUS MODE",
        "query": "Hello AI!",
        "target_class": "BCA Sem 1",
        "subject": "CS"
    }
    try:
        r = requests.post(NODE_URL + "/api/query", json=query_data, headers=headers)
        print(f"AI Query Proxy Test: {r.status_code}")
        if r.status_code == 200:
            print(f"AI Response: {r.json().get('response')[:100]}...")
        else:
            print(f"AI Query Failed: {r.text}")
    except Exception as e:
        print(f"AI Query Request Failed: {e}")

    print("--- Test Complete ---")

if __name__ == "__main__":
    test_restoration()
