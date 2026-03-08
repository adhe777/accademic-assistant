import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import os

async def list_users():
    client = AsyncIOMotorClient("mongodb://localhost:27017")
    db = client.academic_assistant
    users = await db.users.find({}, {"hashed_password": 0}).to_list(100)
    print(f"Total users found: {len(users)}")
    for user in users:
        print(f"Email: {user.get('email')}, Username: {user.get('username')}, Role: {user.get('role')}, Active: {user.get('is_active')}")

if __name__ == "__main__":
    asyncio.run(list_users())
