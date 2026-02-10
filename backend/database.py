from motor.motor_asyncio import AsyncIOMotorClient
import os

# STRICT ISOLATION: New Database Name
DB_NAME = "academic_assistant_db_new"
MONGO_URL = "mongodb://127.0.0.1:27018" 

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# Collections
users_collection = db.get_collection("users")
documents_collection = db.get_collection("documents")
classes_collection = db.get_collection("classes")
