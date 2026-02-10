import requests

BASE_URL = "http://localhost:8090"
ADMIN_EMAIL = "admin@example.com"
ADMIN_PASS = "admin123"

def test_admin_flow():
    # 1. Login as Admin
    print("Logging in as Admin...")
    resp = requests.post(f"{BASE_URL}/auth/token", data={"username": ADMIN_EMAIL, "password": ADMIN_PASS})
    if resp.status_code != 200:
        print(f"Admin Login Failed: {resp.text}")
        return
    
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    print("Admin Logged In.")

    # 2. Fetch Pending Users
    print("\nFetching Pending Users...")
    resp = requests.get(f"{BASE_URL}/auth/pending-users", headers=headers)
    if resp.status_code == 200:
        users = resp.json()
        print(f"Pending Users Found: {len(users)}")
        print(users)
    else:
        print(f"Failed to fetch pending users: {resp.status_code} - {resp.text}")

if __name__ == "__main__":
    test_admin_flow()
