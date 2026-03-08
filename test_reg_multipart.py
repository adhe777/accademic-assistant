import requests

NODE_URL = "http://localhost:5000"

print("Testing Registration with file...")
reg_data = {
    "role": "Student",
    "username": "tester4",
    "full_name": "Test User 4",
    "email": "tester4@example.com",
    "password": "password123",
    "department": "BCA",
    "semester": "Sem 1",
    "roll_number": "123",
    "year_class": "1st Year"
}

files = {
    'file': ('dummy.jpg', b'dummy content', 'image/jpeg')
}

try:
    r = requests.post(NODE_URL + "/auth/register", data=reg_data, files=files)
    print(f"Status: {r.status_code}")
    print(r.text)
except Exception as e:
    print(e)
