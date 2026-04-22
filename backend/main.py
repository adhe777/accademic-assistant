from fastapi import FastAPI, UploadFile, File, Body, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from ocr_service import extract_text_from_file
from ai_service import ai_service as ai
from prompts import SYSTEM_PROMPT, NOTES_SYSTEM_PROMPT, TOPIC_BREAKDOWN_PROMPT, PERSONAL_STUDY_PROMPT
from pydantic import BaseModel
import shutil
import os
import json
import re

app = FastAPI(title="Academic Assistant - AI Microservice")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5000", "http://localhost:5180", "http://localhost:5181", "http://localhost:5182"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Request models ────────────────────────────────────────────────────────────

class AIQueryRequest(BaseModel):
    query: str
    context: str
    user_dept: str
    user_sem: str

class NotesRequest(BaseModel):
    context: str
    user_dept: str
    user_sem: str
    subject: str = "All Subjects"

class TopicBreakdownRequest(BaseModel):
    context: str
    subject: str
    user_dept: str
    user_sem: str

class PersonalQueryRequest(BaseModel):
    query: str
    user_email: str
    chat_history: list = []

class PersonalClearRequest(BaseModel):
    user_email: str

# ─── Standard Routes ───────────────────────────────────────────────────────────

@app.get("/")
async def root():
    return {"message": "AI Microservice is running."}

@app.post("/extract-text")
async def extract_text(file: UploadFile = File(...)):
    """Receives a file from the Node backend, performs OCR, and returns text."""
    text = await extract_text_from_file(file)
    return {"text": text}

@app.post("/generate-answer")
async def generate_answer(req: AIQueryRequest):
    """Receives query and required context from the Node backend, generates an AI response."""
    full_prompt = f"{SYSTEM_PROMPT}\n\n[USER METADATA]\nDEPT: {req.user_dept}\nSEM: {req.user_sem}\n\n[CONTEXT]\n{req.context}\n\n[QUESTION]\n{req.query}"
    response_text = ai.generate_answer(full_prompt)
    return {"response": response_text}

@app.post("/generate-notes")
async def generate_notes(req: NotesRequest):
    """Generates structured study notes (summary, key points, questions) from syllabus context."""
    full_prompt = f"{NOTES_SYSTEM_PROMPT}\n\n[COURSE METADATA]\nDEPT: {req.user_dept}\nSEM: {req.user_sem}\nSUBJECT: {req.subject}\n\n[CONTEXT]\n{req.context}\n\nRespond with the JSON object only."
    raw = ai.generate_answer(full_prompt)
    try:
        match = re.search(r'\{[\s\S]+\}', raw)
        if match:
            return json.loads(match.group())
        return json.loads(raw)
    except Exception:
        return {"raw": raw, "error": "Could not parse structured JSON. Raw response returned."}

@app.post("/analyze-subject")
async def analyze_subject(req: TopicBreakdownRequest):
    """Analyses a subject's notes and returns a structured topic breakdown."""
    full_prompt = f"{TOPIC_BREAKDOWN_PROMPT}\n\n[COURSE METADATA]\nDEPT: {req.user_dept}\nSEM: {req.user_sem}\nSUBJECT: {req.subject}\n\n[CONTEXT]\n{req.context}\n\nRespond with the JSON object only."
    raw = ai.generate_answer(full_prompt)
    try:
        match = re.search(r'\{[\s\S]+\}', raw)
        if match:
            return json.loads(match.group())
        return json.loads(raw)
    except Exception:
        return {"raw": raw, "error": "Could not parse structured JSON. Raw response returned."}

# ─── Personal Study Mode Routes ────────────────────────────────────────────────

@app.post("/personal-upload")
async def personal_upload(file: UploadFile = File(...), user_email: str = Form(...)):
    """
    Receives a PDF from the Node backend.
    Extracts text, chunks it, embeds chunks, and stores in the user's session.
    """
    # Validate: PDF only
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    try:
        text = await extract_text_from_file(file)
    except Exception as e:
        print(f"Extraction Error: {e}")
        raise HTTPException(status_code=422, detail="Unable to process this file. Please upload a valid PDF.")

    if not text or len(text.strip()) < 50:
        raise HTTPException(status_code=422, detail="Unable to extract readable text from this PDF.")

    chunk_count = ai.store_personal_session(user_email, text)
    return {
        "message": f"Document processed successfully. {chunk_count} knowledge chunks extracted.",
        "chunk_count": chunk_count,
        "filename": file.filename
    }


@app.post("/personal-query")
async def personal_query(req: PersonalQueryRequest):
    """
    Answers a student's question ONLY based on their uploaded document (RAG).
    Strictly grounded — no external knowledge used.
    """
    answer = ai.generate_personal_answer(req.user_email, req.query, req.chat_history)
    return {"response": answer}


@app.post("/personal-clear")
async def personal_clear(req: PersonalClearRequest):
    """Clears the user's personal study session."""
    ai.clear_personal_session(req.user_email)
    return {"message": "Personal study context cleared."}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8080)
