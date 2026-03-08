import motor.motor_asyncio
import asyncio

async def run():
    client = motor.motor_asyncio.AsyncIOMotorClient('mongodb://127.0.0.1:27017')
    db = client['academic_assistant_db_new']
    # Update student@gmail.com to Class A
    res1 = await db['users'].update_one({'email': 'student@gmail.com'}, {'$set': {'year_class': 'Class A'}})
    # Update student1@gmail.com to Class B
    res2 = await db['users'].update_one({'email': 'student1@gmail.com'}, {'$set': {'year_class': 'Class B'}})
    print(f"Update results: {res1.modified_count}, {res2.modified_count}")

if __name__ == "__main__":
    asyncio.run(run())
