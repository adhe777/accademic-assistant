import requests
import sys

BASE_URL = "http://127.0.0.1:8090" # Use 127.0.0.1 explicitly
ADMIN_EMAIL = "admin@example.com"
ADMIN_PASS = "admin123"

def test_admin_flow():
    print(f"Connecting to {BASE_URL}...")
    try:
        # 0. Health Check
        resp = requests.get(f"{BASE_URL}/", timeout=10)
        print(f"Server Status: {resp.status_code}")
    except Exception as e:
        print(f"Server unreachable: {e}")
        return

    # 1. Login as Admin
    print("Logging in as Admin...")
    try:
        resp = requests.post(f"{BASE_URL}/auth/token", data={"username": ADMIN_EMAIL, "password": ADMIN_PASS}, timeout=5)
        if resp.status_code != 200:
            print(f"Admin Login Failed: {resp.status_code} - {resp.text}")
            return
        
        token = resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        print("Admin Logged In.")

        # 2. Fetch Pending Users
        print("Fetching Pending Users...")
        resp = requests.get(f"{BASE_URL}/auth/pending-users", headers=headers, timeout=5)
        if resp.status_code == 200:
            users = resp.json()
            print(f"Pending Users Found: {len(users)}")
            print(users)
        else:
            print(f"Failed to fetch pending users: {resp.status_code} - {resp.text}")

    except Exception as e:
        print(f"Error during flow: {e}")

if __name__ == "__main__":
    test_admin_flow()
