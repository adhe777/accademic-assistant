import requests
import sys

BASE_URL = "http://localhost:8000"

def test_scenario():
    print("--- Starting Class-Wise Verification (Sync) ---")
    
    # 1. Register Teacher
    teacher_data = {
        "email": "teacher_cw_sync@test.com",
        "password": "pass",
        "role": "Teacher",
        "name": "Mr. Teacher Sync",
        "department": "Science",
        "employee_id": "T123",
         # requests doesn't handle list in data dict same as httpx sometimes. 
         # We send multiple keys for classes
    }
    # requests data can be list of tuples
    data_tuples = [
        ("email", "teacher_cw_sync@test.com"),
        ("password", "pass"),
        ("role", "Teacher"),
        ("name", "Mr. Teacher Sync"),
        ("department", "Science"),
        ("employee_id", "T123"),
        ("classes", "10A"),
        ("classes", "10B")
    ]
    files = {'file': ('id_card.jpg', b'fake_image_content', 'image/jpeg')}
    
    print("Registering Teacher...")
    r = requests.post(f"{BASE_URL}/register", data=data_tuples, files=files)
    if r.status_code != 200:
        print(f"Teacher Reg Failed: {r.text}")
        return

    # Login Teacher
    r = requests.post(f"{BASE_URL}/login", data={"username": "teacher_cw_sync@test.com", "password": "pass"})
    if r.status_code != 200:
        print(f"Teacher Login Failed: {r.text}")
        return
    teacher_token = r.json()["access_token"]
    teacher_auth = {"Authorization": f"Bearer {teacher_token}"}
    
    # 2. Register Student A
    student_a_tuples = [
        ("email", "student_a_sync@test.com"),
        ("password", "pass"),
        ("role", "Student"),
        ("name", "Student A Sync"),
        ("department", "Science"),
        ("roll_number", "S001"),
        ("year_class", "10A")
    ]
    r = requests.post(f"{BASE_URL}/register", data=student_a_tuples, files=files)
    
    # Login Student A
    r = requests.post(f"{BASE_URL}/login", data={"username": "student_a_sync@test.com", "password": "pass"})
    student_a_token = r.json()["access_token"]
    auth_a = {"Authorization": f"Bearer {student_a_token}"}
    
    # 3. Register Student B
    student_b_tuples = [
        ("email", "student_b_sync@test.com"),
        ("password", "pass"),
        ("role", "Student"),
        ("name", "Student B Sync"),
        ("department", "Science"),
        ("roll_number", "S002"),
        ("year_class", "10B")
    ]
    r = requests.post(f"{BASE_URL}/register", data=student_b_tuples, files=files)
    
    # Login Student B
    r = requests.post(f"{BASE_URL}/login", data={"username": "student_b_sync@test.com", "password": "pass"})
    student_b_token = r.json()["access_token"]
    auth_b = {"Authorization": f"Bearer {student_b_token}"}
    
    # 4. Teacher Upload
    print("Teacher uploading to 10A...")
    upload_tuples = [
        ("class_id", "10A"),
        ("subject", "Physics"),
        ("type", "Syllabus")
    ]
    file_upload = {'file': ('physics_10a.txt', b'Physics Syllabus for 10A', 'text/plain')}
    r = requests.post(f"{BASE_URL}/content/upload", data=upload_tuples, files=file_upload, headers=teacher_auth)
    if r.status_code != 200:
        print(f"Upload Failed: {r.text}")
        return
    doc_id = r.json().get("_id") or r.json().get("id")
    print("Upload Success.")
    
    # 5. Student A Check
    print("Student A (10A) checking materials...")
    r = requests.get(f"{BASE_URL}/content/materials", headers=auth_a)
    docs_a = r.json()
    print(f"Student A sees {len(docs_a)} docs.")
    if len(docs_a) >= 1: # Might be >1 if previous run passed? No, diff email.
        print("PASS: Student A sees material.")
    else:
        print("FAIL: Student A sees nothing.")
        
    # 6. Student B Check
    print("Student B (10B) checking materials...")
    r = requests.get(f"{BASE_URL}/content/materials", headers=auth_b)
    docs_b = r.json()
    print(f"Student B sees {len(docs_b)} docs.")
    if len(docs_b) == 0:
        print("PASS: Student B sees 0 materials.")
    else:
        print("FAIL: Student B sees something.")
        
    # 7. Delete
    print("Teacher deleting...")
    r = requests.delete(f"{BASE_URL}/content/materials/{doc_id}", headers=teacher_auth)
    if r.status_code == 200:
        print("PASS: Delete successful.")
    else:
        print(f"FAIL: Delete {r.status_code} {r.text}")

    print("--- Verification Complete ---")

if __name__ == "__main__":
    test_scenario()
