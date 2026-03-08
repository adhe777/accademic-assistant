import asyncio
from motor.motor_asyncio import AsyncIOMotorClient

async def sync_db_info():
    client = AsyncIOMotorClient("mongodb://127.0.0.1:27017")
    dbs = await client.list_database_names()
    print(f"Databases: {dbs}")
    for db_name in dbs:
        if db_name in ['admin', 'local', 'config']: continue
        db = client[db_name]
        collections = await db.list_collection_names()
        print(f"DB: {db_name}, Collections: {collections}")
        for coll_name in collections:
            count = await db[coll_name].count_documents({})
            print(f"  Collection: {coll_name}, Count: {count}")

if __name__ == "__main__":
    asyncio.run(sync_db_info())
