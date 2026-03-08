import numpy as np
import os
from typing import List, Dict
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

class AIService:
    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY")
        if self.api_key:
            genai.configure(api_key=self.api_key)
            self.model = genai.GenerativeModel('gemini-1.5-flash-latest')
            print("AIService initialized with Google Gemini.")
        else:
            print("WARNING: GEMINI_API_KEY not found. AI Service in stub mode.")
            self.model = None

    def get_embedding(self, text: str):
        # Still stubbed to avoid sentence-transformers hangs
        return np.random.rand(384).astype('float32')

    def generate_answer(self, prompt: str):
        if not self.model:
            return "AI Service is in Stub mode (API Key missing). This is a mock response."
        
        try:
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e:
            print(f"Gemini Error: {e}")
            return f"Error generating answer: {str(e)}"

    def add_to_index(self, class_id: str, doc_id: str, text: str):
        # MOCK indexing for Lite version
        print(f"Lite Index: Added {doc_id} to group {class_id}")
        
    def search(self, class_id: str, query: str, k: int = 3) -> List[str]:
        # Simple search logic could be added here, 
        # but for Lite we'll rely on the routes fetching context by class/subject directly
        # and search returning IDs that match the query keywords if needed.
        # For now, we return empty so the route defaults to fetching all docs in class/subject.
        return []

ai_service = AIService()
