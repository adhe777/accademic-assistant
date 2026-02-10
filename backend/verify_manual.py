import requests

URL = "http://localhost:8090/auth/register"

def test_register():
    # Dummy file
    files = {'file': ('test_card.txt', b'dummy content', 'text/plain')}
    data = {
        'username': 'manual_test',
        'email': 'manual@test.com',
        'password': 'password123',
        'role': 'Student',
        'full_name': 'Manual Test',
        'department': 'CS',
        'roll_number': '12345',
        'year_class': 'Year 1'
    }
    
    try:
        response = requests.post(URL, data=data, files=files)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_register()
