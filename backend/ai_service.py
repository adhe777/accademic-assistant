import numpy as np
import os
from typing import List, Dict
import faiss
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

try:
    from sentence_transformers import SentenceTransformer
except ImportError:
    SentenceTransformer = None

class AIService:
    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY")
        self.use_gemini = False
        self.model = None
        
        if self.api_key:
            try:
                genai.configure(api_key=self.api_key)
                self.use_gemini = True
                print("Gemini API Configured.")
            except Exception as e:
                print(f"Gemini Configuration Failed: {e}")

        if not self.use_gemini and SentenceTransformer:
            try:
                self.model = SentenceTransformer('all-MiniLM-L6-v2') 
                print("Local SentenceTransformer loaded.")
            except Exception as e:
                print(f"CRITICAL WARNING: SentenceTransformer failed to load (Low Memory?): {e}")
                self.model = None
        
        # FAISS Index
        self.indices = {} # {class_id: IndexFlatL2}
        self.metadata = {} # {class_id: {faiss_id: doc_id}}

    def get_embedding(self, text: str):
        if self.use_gemini:
            try:
                # Gemini embedding model
                result = genai.embed_content(
                    model="models/embedding-001",
                    content=text,
                    task_type="retrieval_document",
                    title="Academic Content"
                )
                return result['embedding']
            except Exception as e:
                print(f"Gemini Embedding Error: {e}")
                # Fallback or return zeros
                return np.zeros(768).astype('float32') # Gemini output is 768 dim usually

        if not self.model:
            return np.random.rand(384).astype('float32') # Mock return
        return self.model.encode([text])[0]

    def generate_answer(self, prompt: str):
        if self.use_gemini:
            try:
                model = genai.GenerativeModel('gemini-pro')
                response = model.generate_content(prompt)
                return response.text
            except Exception as e:
                return f"Gemini Generation Error: {e}"
        
        return "Gemini API Key missing. Mock Answer."

    def add_to_index(self, class_id: str, doc_id: str, text: str):
        if not text:
            return
            
        embedding = self.get_embedding(text)
        vector = np.array([embedding]).astype('float32')
        
        if class_id not in self.indices:
            dimension = vector.shape[1]
            self.indices[class_id] = faiss.IndexFlatL2(dimension)
            self.metadata[class_id] = {}
        
        index = self.indices[class_id]
        faiss_id = index.ntotal
        index.add(vector)
        self.metadata[class_id][faiss_id] = doc_id
        
    def search(self, class_id: str, query: str, k: int = 3) -> List[str]:
        """
        Returns list of relevant doc_ids
        """
        if class_id not in self.indices:
            return []
            
        embedding = self.get_embedding(query)
        vector = np.array([embedding]).astype('float32')
        
        index = self.indices[class_id]
        D, I = index.search(vector, k)
        
        doc_ids = []
        for idx in I[0]:
            if idx != -1:
                doc_id = self.metadata[class_id].get(idx)
                if doc_id:
                    doc_ids.append(doc_id)
        return doc_ids

ai_service = AIService()
