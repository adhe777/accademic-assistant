import requests

URL = "http://localhost:8000/auth/register"

def create_admin():
    data = {
        "username": "admin",
        "email": "admin@example.com",
        "password": "admin123",
        "role": "Admin",
        "full_name": "System Administrator"
    }
    # Optional fields to satisfy Pydantic/Form if needed, though they default to None
    try:
        response = requests.post(URL, data=data)
        if response.status_code == 200:
            print("Admin created successfully.")
        else:
            print(f"Failed: {response.status_code} - {response.text}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    create_admin()
