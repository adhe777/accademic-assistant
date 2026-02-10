import requests
import time
import sys

BASE_URL = "http://localhost:8002"

def log(msg):
    print(msg)
    with open("verification.log", "a") as f:
        f.write(msg + "\n")

def test_flow():
    # Clear log
    with open("verification.log", "w") as f:
        f.write("Starting verification...\n")

    try:
        # 1. Register a Student
        log("Registering Student...")
        student_data = {
            "email": "student@test.com",
            "password": "password123",
            "role": "Student",
            "name": "Test Student",
            "department": "CS",
            "roll_number": "123",
            "year_class": "2025"
        }
        files = {'file': ('id_card.png', b'dummy content', 'image/png')}
        
        resp = requests.post(f"{BASE_URL}/register", data=student_data, files=files)
        log(f"Register Response: {resp.status_code} - {resp.text}")
        if resp.status_code != 200:
            log("Registration failed!")
            return
        student_id = resp.json()["id"]

        # 2. Login as Student (Should fail - PENDING)
        log("Logging in as Student (Expected Failure)...")
        login_data = {"username": "student@test.com", "password": "password123"}
        resp = requests.post(f"{BASE_URL}/login", data=login_data)
        log(f"Login Response: {resp.status_code} - {resp.text}")
        if resp.status_code == 400 and "PENDING" in resp.text:
            log("Correctly denied pending user.")
        else:
            log("Unexpected login response for pending user.")

        # 3. Login as Admin
        log("Logging in as Admin...")
        admin_data = {"username": "Admin", "password": "admin123"}
        resp = requests.post(f"{BASE_URL}/login", data=admin_data)
        log(f"Admin Login Response: {resp.status_code}")
        if resp.status_code != 200:
            log("Admin login failed!")
            return
        admin_token = resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {admin_token}"}

        # 4. Approve Student
        log(f"Approving Student {student_id}...")
        resp = requests.post(f"{BASE_URL}/admin/approve/{student_id}", headers=headers)
        log(f"Approve Response: {resp.status_code} - {resp.text}")

        # 5. Login as Student (Should succeed)
        log("Logging in as Student (Expected Success)...")
        resp = requests.post(f"{BASE_URL}/login", data=login_data)
        log(f"Login Response: {resp.status_code} - {resp.text}")
        if resp.status_code == 200:
            log("Student login successful!")
        else:
            log("Student login failed after approval.")
            
    except Exception as e:
        log(f"Exception: {e}")

if __name__ == "__main__":
    log("Waiting for server...")
    time.sleep(5) 
    test_flow()
