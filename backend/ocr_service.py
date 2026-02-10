from fastapi import UploadFile
import pypdf
import io

async def extract_text_from_file(file: UploadFile) -> str:
    content = await file.read()
    
    if file.filename.lower().endswith('.pdf'):
        try:
            pdf_reader = pypdf.PdfReader(io.BytesIO(content))
            text = ""
            for page in pdf_reader.pages:
                text += page.extract_text() + "\n"
            return text
        except Exception as e:
            return f"Error reading PDF: {str(e)}"
            
    elif file.filename.lower().endswith('.txt') or file.filename.lower().endswith('.md'):
        try:
            return content.decode('utf-8')
        except Exception as e:
             return f"Error reading text file: {str(e)}"
    
    else:
        return "Unsupported file format. Please upload PDF or Text files."

