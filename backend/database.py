from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv

load_dotenv()

# Load connection string from environment
MONGO_URL = os.getenv("MONGODB_URI", "mongodb://127.0.0.1:27017")
DB_NAME = "academic_assistant_db_new"

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# Collections
users_collection = db.get_collection("users")
documents_collection = db.get_collection("documents")
classes_collection = db.get_collection("classes")
