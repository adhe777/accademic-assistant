import pymongo
import time
import os
from dotenv import load_dotenv
load_dotenv()

URL = os.getenv("MONGODB_URI", "mongodb://127.0.0.1:27017")

def test_mongo():
    print(f"Testing connection to {URL}...")
    start = time.time()
    try:
        client = pymongo.MongoClient(URL, serverSelectionTimeoutMS=2000)
        # Force connection
        info = client.server_info()
        duration = time.time() - start
        print(f"Connection Successful! Time taken: {duration:.4f}s")
        print(f"Server Info: {info.get('version')}")
        
        db = client["academic_assistant_db_new"]
        count = db.users.count_documents({})
        print(f"Users in DB: {count}")
        
    except Exception as e:
        print(f"Connection Failed: {e}")

if __name__ == "__main__":
    test_mongo()
