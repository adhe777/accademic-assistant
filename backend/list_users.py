import pymongo
import sys

# Connect to the isolated database
MONGO_URL = "mongodb://127.0.0.1:27018"
DB_NAME = "academic_assistant_db_new"

def list_users():
    try:
        client = pymongo.MongoClient(MONGO_URL, serverSelectionTimeoutMS=5000)
        db = client[DB_NAME]
        # Test connection
        client.server_info()
        
        users = list(db.users.find())
        
        if not users:
            print("No users found in the database.")
            return

        print(f"\n--- Found {len(users)} User(s) ---")
        for user in users:
            print(f"ID       : {user.get('_id')}")
            print(f"Email    : {user.get('email')}")
            print(f"Role     : {user.get('role')}")
            print(f"Active   : {user.get('is_active', False)}")
            print(f"Password : [HASHED] - Cannot display plain text") 
            print("-" * 40)
            
    except Exception as e:
        print(f"Error connecting to DB: {e}")

if __name__ == "__main__":
    list_users()
