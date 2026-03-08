from pymongo import MongoClient

def migrate_emails():
    try:
        client = MongoClient("mongodb://127.0.0.1:27017")
        db = client["academic_assistant_db_new"]
        users = list(db.users.find())
        print(f"Starting email migration for {len(users)} users...")
        for user in users:
            old_email = user.get("email")
            if old_email:
                new_email = old_email.lower()
                if old_email != new_email:
                    db.users.update_one({"_id": user["_id"]}, {"$set": {"email": new_email}})
                    print(f"Updated: {old_email} -> {new_email}")
        print("Migration complete.")
    except Exception as e:
        print(f"Error during migration: {e}")

if __name__ == "__main__":
    migrate_emails()
