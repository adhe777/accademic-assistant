from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Body
from typing import List, Optional
from database import documents_collection
from auth import get_current_active_user
from ocr_service import extract_text_from_file
from ai_service import ai_service
from prompts import SYSTEM_PROMPT
import shutil
import os
from bson import ObjectId

router = APIRouter()

@router.post("/upload")
async def upload_document(
    title: str = Form(None), 
    subject: str = Form(None), 
    type: str = Form(None), 
    context_type: str = Form(None), 
    class_id: str = Form(None),
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_active_user)
):
    role = current_user["role"]
    
    # Normalizing inputs
    final_title = title or subject or file.filename
    final_context_type = context_type or type or "Syllabus"
    
    # Permission Check
    if final_context_type == "Syllabus" and role != "Teacher":
        raise HTTPException(status_code=403, detail="Only teachers can upload Syllabus")
    if final_context_type == "Personal" and role != "Student":
        # Allow students to upload Personal notes
        pass

    # Save File
    os.makedirs("uploads/documents", exist_ok=True)
    file_path = f"uploads/documents/{file.filename}"
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    # Re-open for OCR
    file.file.seek(0)
    text_content = await extract_text_from_file(file)
    
    # DB Entry
    doc_data = {
        "title": final_title,
        "subject": subject,
        "type": final_context_type,
        "filename": file.filename,
        "path": file_path,
        "uploaded_by": current_user["email"],
        "context_type": final_context_type, 
        "class_context": class_id,
        "extracted_text": text_content,
        "created_at": str(os.path.getctime(file_path)) 
    }
    result = await documents_collection.insert_one(doc_data)
    
    # FAISS Index
    index_key = ""
    if final_context_type == "Syllabus":
        index_key = f"class_{class_id}" if class_id else "global_syllabus"
    else:
        index_key = f"user_{current_user['_id']}"
        
    ai_service.add_to_index(index_key, str(result.inserted_id), text_content)
    
    return {"message": "Upload successful", "doc_id": str(result.inserted_id)}

@router.get("/context/status")
async def get_context_status(current_user: dict = Depends(get_current_active_user)):
    # Calculate available context status for the user
    # 1. Syllabus chars (Approximation based on AI index or DB)
    # 2. Personal chars
    # For now, we interact with AI Service or query DB.
    # AI Service might not expose stats easily unless we added it.
    # Simpler: Count length of indexed docs in DB for now.
    
    # Syllabus (Global or Class) - Assuming Global + Class for now
    # We need user's class.
    user_classes = current_user.get("classes", []) # List of class IDs or names
    
    syllabus_ids = []
    # Fetch global
    global_docs = await documents_collection.find({"context_type": "Syllabus", "class_context": None}).to_list(1000)
    
    # Fetch class specific
    class_docs = []
    if user_classes:
        # Assuming simple class string match for demo
        class_docs = await documents_collection.find({"context_type": "Syllabus", "class_context": {"$in": user_classes}}).to_list(1000)
        
    syllabus_len = sum([len(d.get('extracted_text', '')) for d in global_docs + class_docs])
    
    # Personal
    personal_docs = await documents_collection.find({"context_type": "Personal", "uploaded_by": current_user["email"]}).to_list(1000)
    personal_len = sum([len(d.get('extracted_text', '')) for d in personal_docs])
    
    return {
        "syllabus_length": syllabus_len,
        "personal_length": personal_len
    }

@router.get("/materials")
async def get_materials(class_id: str = None, current_user: dict = Depends(get_current_active_user)):
    filter_q = {}
    if class_id:
        filter_q["class_context"] = class_id
        
    cursor = documents_collection.find(filter_q)
    docs = await cursor.to_list(length=100)
    for doc in docs:
        doc["_id"] = str(doc["_id"])
    return docs

@router.delete("/materials/{doc_id}")
async def delete_material(doc_id: str, current_user: dict = Depends(get_current_active_user)):
    if current_user["role"] != "Teacher":
        raise HTTPException(status_code=403, detail="Only teachers can delete materials")
        
    result = await documents_collection.delete_one({"_id": ObjectId(doc_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Document not found")
    return {"message": "Deleted successfully"}

@router.post("/query")
async def query_content(
    query: str = Body(..., embed=True),
    mode: str = Body(...), 
    class_id: Optional[str] = Body(None),
    current_user: dict = Depends(get_current_active_user)
):
    relevant_ids = []
    
    # Determine Scope
    keys = []
    if mode == "Syllabus":
        # Global + Class
        keys.append("global_syllabus")
        if class_id:
             keys.append(f"class_{class_id}")
        elif "classes" in current_user and current_user["classes"]:
             # Try user's classes
             for c in current_user["classes"]:
                 keys.append(f"class_{c}")
    
    if mode == "Personal":
        keys.append(f"user_{current_user['_id']}")
        
    # Search
    for key in keys:
        ids = ai_service.search(key, query)
        relevant_ids.extend(ids)
        
    relevant_ids = list(set(relevant_ids))
    
    # Fetch Context
    context_text = ""
    sources = []
    if relevant_ids:
        valid_oids = []
        for rid in relevant_ids:
            if ObjectId.is_valid(rid):
                valid_oids.append(ObjectId(rid))
                
        if valid_oids:
            cursor = documents_collection.find({"_id": {"$in": valid_oids}})
            docs = await cursor.to_list(length=100)
            for doc in docs:
                context_text += f"\n--- Source: {doc.get('title')} ---\n{doc.get('extracted_text','')[:1000]}...\n"
                sources.append(doc.get('title'))
            
    if not context_text:
        context_text = "No relevant documents found."

    # Generate Response
    full_prompt = f"{SYSTEM_PROMPT}\n\nCONTEXT:\n{context_text}\n\nUSER QUESTION: {query}"
    
    response_text = ai_service.generate_answer(full_prompt)

    return {"response": response_text, "sources": sources}
