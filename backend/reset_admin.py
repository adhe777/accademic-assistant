import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from auth import get_password_hash

async def reset_admin():
    client = AsyncIOMotorClient("mongodb://127.0.0.1:27017")
    db = client["academic_assistant_db_new"]
    new_hash = get_password_hash("admin123")
    
    result = await db.users.update_one(
        {"email": "admin@example.com"},
        {"$set": {"hashed_password": new_hash, "is_active": True}}
    )
    
    if result.modified_count > 0:
        print("Admin password reset to 'admin123' successfully.")
    else:
        print("Admin user not found or password already matches.")

if __name__ == "__main__":
    asyncio.run(reset_admin())
