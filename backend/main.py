from fastapi import FastAPI, UploadFile, File, Body
from fastapi.middleware.cors import CORSMiddleware
from ocr_service import extract_text_from_file
from ai_service import ai_service as ai
from prompts import SYSTEM_PROMPT
from pydantic import BaseModel
import shutil
import os

app = FastAPI(title="Academic Assistant - AI Microservice")

# Update CORS to allow requests from the new Node.js backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5000", "http://localhost:5180", "http://localhost:5181", "http://localhost:5182"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class AIQueryRequest(BaseModel):
    query: str
    context: str
    user_dept: str
    user_sem: str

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
