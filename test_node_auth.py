import requests

NODE_URL = "http://localhost:5000"

print("Testing Registration...")
reg_data = {
    "username": "tester2",
    "email": "tester2@example.com",
    "password": "password123",
    "role": "Admin",
    "full_name": "Test User 2"
}
try:
    r = requests.post(NODE_URL + "/auth/register", json=reg_data)
    print(f"Status: {r.status_code}")
    print(r.text)
except Exception as e:
    print(e)
