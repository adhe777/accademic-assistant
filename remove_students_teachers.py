import pymongo

def remove_users():
    try:
        # Connect to the MongoDB instance used by the Node.js backend
        client = pymongo.MongoClient("mongodb://127.0.0.1:27017/")
        db = client["academic_assistant_node"]
        
        # We also might want to clean up the old database if the user means that one too
        db_old = client["academic_assistant_db_new"]

        # Delete users with role 'Student' or 'Teacher' in the new Node.js db
        result = db.users.delete_many({"role": {"$in": ["Student", "Teacher", "student", "teacher"]}})
        print(f"Deleted {result.deleted_count} student/teacher accounts from 'academic_assistant_node'.")

        # Delete users in the old Python db just in case
        result_old = db_old.users.delete_many({"role": {"$in": ["Student", "Teacher", "student", "teacher"]}})
        print(f"Deleted {result_old.deleted_count} student/teacher accounts from 'academic_assistant_db_new'.")

    except Exception as e:
        print(f"Error removing users: {e}")

if __name__ == "__main__":
    remove_users()
