import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from auth import verify_password

async def verify_admin_login():
    client = AsyncIOMotorClient("mongodb://127.0.0.1:27017")
    db = client["academic_assistant_db_new"]
    user = await db.users.find_one({"email": "admin@example.com"})
    
    if not user:
        print("Admin user not found in database.")
        return

    password_to_test = "admin123" # Assumption
    is_match = verify_password(password_to_test, user["hashed_password"])
    
    print(f"User: {user['email']}")
    print(f"Role: {user['role']}")
    print(f"Is Active: {user.get('is_active')}")
    print(f"Password 'admin123' match: {is_match}")
    
    if not is_match:
        # Try common alternatives or check hash format
        print(f"Stored Hash: {user['hashed_password']}")

if __name__ == "__main__":
    asyncio.run(verify_admin_login())
