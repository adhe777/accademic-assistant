import requests
import json

NODE_URL = "http://localhost:5000"

print("--- Testing Registration with detailed logging ---")
reg_data = {
    "role": "Student",
    "username": "tester_debug",
    "full_name": "Debug Tester",
    "email": "debug_tester@example.com",
    "password": "password123",
    "department": "BCA",
    "semester": "Sem 1",
    "roll_number": "999",
    "year_class": "1st Year"
}

files = {
    'file': ('test.jpg', b'dummy content', 'image/jpeg')
}

try:
    print(f"Sending POST to {NODE_URL}/auth/register...")
    r = requests.post(NODE_URL + "/auth/register", data=reg_data, files=files)
    print(f"Status Code: {r.status_code}")
    try:
        print(f"Response Body: {json.dumps(r.json(), indent=2)}")
    except:
        print(f"Response Body (Raw): {r.text}")
except Exception as e:
    print(f"Request failed: {e}")
