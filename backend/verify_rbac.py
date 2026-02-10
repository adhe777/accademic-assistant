from fastapi.testclient import TestClient
from backend.main import app
from backend.auth import get_current_active_user

client = TestClient(app)

# Mock Users
teacher_user = {"email": "teacher@example.com", "role": "Teacher", "status": "APPROVED"}
student_user = {"email": "student@example.com", "role": "Student", "status": "APPROVED"}

def mock_teacher():
    return teacher_user

def mock_student():
    return student_user

def test_rbac():
    print("Testing RBAC...")
    
    # 1. Test Teacher Upload Syllabus (Should Succeed)
    app.dependency_overrides[get_current_active_user] = mock_teacher
    files = {'file': ('syllabus.txt', b'Syllabus Content', 'text/plain')}
    response = client.post("/upload/syllabus", files=files)
    if response.status_code == 200:
        print("PASS: Teacher upload syllabus")
    else:
        print(f"FAIL: Teacher upload syllabus - {response.status_code} {response.json()}")

    # 2. Test Student Upload Syllabus (Should Fail)
    app.dependency_overrides[get_current_active_user] = mock_student
    files = {'file': ('syllabus.txt', b'Syllabus Content', 'text/plain')}
    response = client.post("/upload/syllabus", files=files)
    if response.status_code == 403:
        print("PASS: Student upload syllabus denied")
    else:
        print(f"FAIL: Student upload syllabus not denied - {response.status_code}")

    # 3. Test Student Upload Personal (Should Succeed)
    app.dependency_overrides[get_current_active_user] = mock_student
    files = {'file': ('notes.txt', b'My Notes', 'text/plain')}
    response = client.post("/upload/personal", files=files)
    if response.status_code == 200:
        print("PASS: Student upload personal")
    else:
        print(f"FAIL: Student upload personal - {response.status_code}")

    # 4. Test Teacher Upload Personal (Should Fail)
    app.dependency_overrides[get_current_active_user] = mock_teacher
    files = {'file': ('notes.txt', b'My Notes', 'text/plain')}
    response = client.post("/upload/personal", files=files)
    if response.status_code == 403:
        print("PASS: Teacher upload personal denied")
    else:
        print(f"FAIL: Teacher upload personal not denied - {response.status_code}")

    # 5. Test Student Query Personal Mode (Should Succeed)
    app.dependency_overrides[get_current_active_user] = mock_student
    response = client.post("/query", json={"mode": "PERSONAL STUDY MODE", "query": "help"})
    if response.status_code == 200:
        print("PASS: Student query personal mode")
    else:
        print(f"FAIL: Student query personal mode - {response.status_code} {response.json()}")

    # 6. Test Teacher Query Personal Mode (Should Fail)
    app.dependency_overrides[get_current_active_user] = mock_teacher
    response = client.post("/query", json={"mode": "PERSONAL STUDY MODE", "query": "help"})
    if response.status_code == 403:
        print("PASS: Teacher query personal mode denied")
    else:
        print(f"FAIL: Teacher query personal mode not denied - {response.status_code}")

    app.dependency_overrides = {}

if __name__ == "__main__":
    test_rbac()
