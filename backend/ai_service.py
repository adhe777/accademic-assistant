import numpy as np
import os
from typing import List, Dict
import google.generativeai as genai
from dotenv import load_dotenv
from prompts import PERSONAL_STUDY_PROMPT

load_dotenv()

# ─── Per-user session store ────────────────────────────────────────────────────
# Structure: { user_email: { "chunks": [...], "embeddings": np.ndarray } }
PERSONAL_SESSIONS: Dict[str, Dict] = {}


class AIService:
    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY")
        if self.api_key:
            genai.configure(api_key=self.api_key)
            self.model = genai.GenerativeModel('gemini-pro-latest')
            print("AIService initialized with stable Google Gemini Pro Latest.")
        else:
            print("WARNING: GEMINI_API_KEY not found. AI Service in stub mode.")
            self.model = None

    # ── Utility ─────────────────────────────────────────────────────────────

    def chunk_text(self, text: str, chunk_size: int = 500, overlap: int = 80) -> List[str]:
        """Split text into overlapping fixed-size word chunks."""
        words = text.split()
        chunks = []
        step = chunk_size - overlap
        for i in range(0, len(words), step):
            chunk = " ".join(words[i:i + chunk_size])
            if chunk.strip():
                chunks.append(chunk)
        return chunks

    def embed_text(self, text: str) -> np.ndarray:
        """Embed a single text string via Gemini gemini-embedding-001."""
        if not self.api_key:
            return np.random.rand(768).astype("float32")
        result = genai.embed_content(
            model="models/gemini-embedding-001",
            content=text,
            task_type="retrieval_document"
        )
        return np.array(result["embedding"], dtype="float32")

    def embed_query(self, text: str) -> np.ndarray:
        """Embed a query string."""
        if not self.api_key:
            return np.random.rand(768).astype("float32")
        result = genai.embed_content(
            model="models/gemini-embedding-001",
            content=text,
            task_type="retrieval_query"
        )
        return np.array(result["embedding"], dtype="float32")

    def cosine_similarity(self, a: np.ndarray, b: np.ndarray) -> float:
        """Compute cosine similarity between two vectors."""
        norm_a = np.linalg.norm(a)
        norm_b = np.linalg.norm(b)
        if norm_a == 0 or norm_b == 0:
            return 0.0
        return float(np.dot(a, b) / (norm_a * norm_b))

    # ── Personal Study Session Management ───────────────────────────────────

    def store_personal_session(self, user_email: str, text: str) -> int:
        """Chunk, embed, and store extracted PDF text for a user session."""
        chunks = self.chunk_text(text)
        if not chunks:
            return 0
        
        # Optimized: Batch embedding to prevent timeouts and rate-limit issues
        all_embeddings = []
        batch_size = 50 # Gemini supports batching, 50 is a safe chunk size for concurrent embedding
        
        try:
            for i in range(0, len(chunks), batch_size):
                batch = chunks[i:i + batch_size]
                result = genai.embed_content(
                    model="models/gemini-embedding-001",
                    content=batch,
                    task_type="retrieval_document"
                )
                all_embeddings.extend(result["embedding"])
        except Exception as e:
            print(f"[PersonalStudy] Embedding Error: {e}")
            raise e
            
        embeddings = np.array(all_embeddings, dtype="float32")
        PERSONAL_SESSIONS[user_email] = {"chunks": chunks, "embeddings": embeddings}
        print(f"[PersonalStudy] Stored {len(chunks)} chunks for {user_email}")
        return len(chunks)

    def clear_personal_session(self, user_email: str):
        """Remove a user's session data."""
        if user_email in PERSONAL_SESSIONS:
            del PERSONAL_SESSIONS[user_email]
            print(f"[PersonalStudy] Cleared session for {user_email}")

    def search_personal_session(self, user_email: str, query: str, top_k: int = 4) -> List[str]:
        """Return the top_k most relevant chunks from the user's session."""
        session = PERSONAL_SESSIONS.get(user_email)
        if not session or not session["chunks"]:
            return []
        query_vec = self.embed_query(query)
        scores = [self.cosine_similarity(query_vec, emb) for emb in session["embeddings"]]
        top_indices = sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)[:top_k]
        return [session["chunks"][i] for i in top_indices]

    # ── AI Answer Generation ─────────────────────────────────────────────────

    def get_embedding(self, text: str):
        """Legacy stub — kept for backwards compatibility."""
        return np.random.rand(384).astype("float32")

    def generate_answer(self, prompt: str) -> str:
        """General purpose answer (used by Syllabus mode, Notes, Topic Breakdown)."""
        if not self.model:
            return "AI Service is in Stub mode (API Key missing). This is a mock response."
        try:
            import time
            for attempt in range(3):
                try:
                    response = self.model.generate_content(prompt)
                    return response.text
                except Exception as e:
                    if "429" in str(e) and attempt < 2:
                        wait_time = (attempt + 1) * 5
                        print(f"Rate limited. Retrying in {wait_time}s...")
                        time.sleep(wait_time)
                        continue
                    raise e
        except Exception as e:
            print(f"Gemini Error: {e}")
            return f"Error generating answer: {str(e)}"

    def generate_personal_answer(self, user_email: str, query: str, chat_history: List[str] = []) -> str:
        """
        RAG answer strictly grounded in the user's uploaded document.
        Uses the advanced PERSONAL_STUDY_PROMPT to handle context and intent.
        """
        top_chunks = self.search_personal_session(user_email, query, top_k=4)

        if not top_chunks:
            if user_email not in PERSONAL_SESSIONS:
                return "❗ No document uploaded. Please upload a PDF to use Personal Study Mode."
            return "This information is not available in the uploaded document."

        # Format retrieved chunks
        retrieved_chunks_text = "\n\n".join(
            [f"[Excerpt {i+1}]:\n{chunk}" for i, chunk in enumerate(top_chunks)]
        )

        # Format chat history
        history_text = "\n".join(chat_history) if chat_history else "No previous conversation."

        # Construct advanced prompt
        prompt = PERSONAL_STUDY_PROMPT.format(
            chat_history=history_text,
            retrieved_chunks=retrieved_chunks_text,
            question=query
        )

        return self.generate_answer(prompt)

    def add_to_index(self, class_id: str, doc_id: str, text: str):
        print(f"Lite Index: Added {doc_id} to group {class_id}")

    def search(self, class_id: str, query: str, k: int = 3) -> List[str]:
        return []


ai_service = AIService()
