import motor.motor_asyncio
import asyncio

async def run():
    client = motor.motor_asyncio.AsyncIOMotorClient('mongodb://127.0.0.1:27017')
    db = client['academic_assistant_db_new']
    users = await db['users'].find().to_list(100)
    print("--- USERS ---")
    for u in users:
        print(f"Email: {u.get('email')}, Role: {u.get('role')}, Class: {u.get('year_class')}, Classes: {u.get('classes')}")
    
    docs = await db['documents'].find().to_list(100)
    print("\n--- DOCUMENTS ---")
    for d in docs:
        print(f"Title: {d.get('title')}, Type: {d.get('type')}, Context: {d.get('context_type')}, Class: {d.get('class_context')}")

if __name__ == "__main__":
    asyncio.run(run())
