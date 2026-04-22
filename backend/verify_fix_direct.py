import requests
import os

def test_personal_upload():
    # URL of the Python AI Microservice
    url = "http://localhost:8000/personal-upload"
    
    # We need a sample PDF or we can mock a PDF file with content
    # For a quick test, we'll try to find any small pdf in the uploads folder or just create a dummy string if the service allows
    # But the service specifically checks for .pdf extension and content len > 50
    
    # Let's see if there's a pdf in the project we can use
    test_pdf = "sample_test.pdf"
    with open(test_pdf, "wb") as f:
        # Minimal valid-ish PDF content for testing (not a real PDF structure, but let's see if pypdf handles it or fails gracefully)
        # Actually, let's just use a real file if possible. I'll check directory.
        f.write(b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>\nendobj\n4 0 obj\n<< /Length 100 >>\nstream\nBT /F1 12 Tf 70 700 Td (This is a test document with enough characters to pass the length check in the AI service.) Tj ET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f\n0000000009 00000 n\n0000000058 00000 n\n0000000115 00000 n\n0000000212 00000 n\ntrailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n361\n%%EOF")

    files = {'file': (test_pdf, open(test_pdf, 'rb'), 'application/pdf')}
    data = {'user_email': 'test@example.com'}
    
    try:
        print(f"Sending request to {url}...")
        response = requests.post(url, files=files, data=data)
        print(f"Status: {response.status_code}")
        print(f"Response: {response.json()}")
    except Exception as e:
        print(f"Test failed: {e}")
    finally:
        if os.path.exists(test_pdf):
            os.remove(test_pdf)

if __name__ == "__main__":
    test_personal_upload()
