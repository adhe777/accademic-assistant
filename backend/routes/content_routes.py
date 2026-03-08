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
    semester: str = Form(None),
    department: str = Form(None),
    module: str = Form(None),
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_active_user)
):
    role = current_user["role"]
    user_dept = current_user.get("department")
    
    # Normalizing inputs
    final_title = title or subject or file.filename
    final_context_type = context_type or type or "Syllabus"
    final_department = department or user_dept
    final_semester = semester
    
    # Permission Check
    if final_context_type == "Syllabus":
        if role != "Teacher":
            raise HTTPException(status_code=403, detail="Only teachers can upload Syllabus")
        # Teacher cannot upload notes outside their assigned department
        if user_dept and final_department != user_dept:
             raise HTTPException(status_code=403, detail=f"Permission denied. You can only upload for {user_dept} department.")
        if not final_semester:
            raise HTTPException(status_code=400, detail="Semester is mandatory for syllabus uploads.")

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
        "department": final_department,
        "semester": final_semester,
        "module": module,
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
    role = current_user.get("role")
    user_email = current_user.get("email")
    user_dept = current_user.get("department")
    user_sem = current_user.get("semester")
    
    # Standardize class retrieval: students use year_class, teachers might use a list of classes
    user_class = current_user.get("year_class") or current_user.get("class_id")
    user_classes = current_user.get("classes", [])
    
    if role == "Student" and user_class:
        user_classes = [user_class]
        
    # Syllabus (Global or Class) - Includes everything NOT personal
    # Fetch global (no class context)
    # STRICT FILTER: Must match department and semester for students
    query = {"context_type": {"$ne": "Personal"}}
    if role == "Student":
        if user_dept: query["department"] = user_dept
        if user_sem: query["semester"] = user_sem
        
    global_docs = await documents_collection.find({**query, "class_context": None}).to_list(1000)
    
    # Fetch class specific
    class_docs = []
    if user_classes:
        class_docs = await documents_collection.find({**query, "class_context": {"$in": user_classes}}).to_list(1000)
        
    syllabus_len = sum([len(d.get('extracted_text', '')) for d in global_docs + class_docs])
    
    # Personal
    personal_docs = await documents_collection.find({"context_type": "Personal", "uploaded_by": user_email}).to_list(1000)
    personal_len = sum([len(d.get('extracted_text', '')) for d in personal_docs])
    
    return {
        "syllabus_length": syllabus_len,
        "personal_length": personal_len
    }

@router.get("/materials")
async def get_materials(class_id: str = None, current_user: dict = Depends(get_current_active_user)):
    role = current_user.get("role")
    user_dept = current_user.get("department")
    user_sem = current_user.get("semester")
    filter_q = {}
    
    if role == "Student":
        # Rule: Only see materials for your department and semester
        if user_dept: filter_q["department"] = user_dept
        if user_sem: filter_q["semester"] = user_sem
        
        # Automatically filter for student's class if not provided
        student_class = current_user.get("year_class") or current_user.get("class_id")
        if student_class:
            filter_q["class_context"] = student_class
    elif class_id:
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

@router.get("/download/{doc_id}")
async def download_document(doc_id: str, current_user: dict = Depends(get_current_active_user)):
    """
    STRICT ACCESS RULE:
    1. Verify user role.
    2. Verify Department and Semester match for Syllabus materials.
    3. Verify ownership for Personal materials.
    """
    doc = await documents_collection.find_one({"_id": ObjectId(doc_id)})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    user_dept = current_user.get("department")
    user_sem = current_user.get("semester")
    user_email = current_user.get("email")
    role = current_user.get("role")
    
    # 1. Ownership / Visibility Check
    if doc.get("context_type") == "Personal":
        if doc.get("uploaded_by") != user_email:
            raise HTTPException(status_code=403, detail="Access denied. This is a personal document.")
    else:
        # Syllabus / Neutral
        if role == "Student":
            if doc.get("department") != user_dept or doc.get("semester") != user_sem:
                 raise HTTPException(status_code=403, detail="Access denied. Content belongs to a different Department or Semester.")

    file_path = doc.get("path")
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found on server")
        
    return FileResponse(file_path, filename=doc.get("filename"))

@router.post("/query")
async def query_content(
    query: str = Body(..., embed=True),
    mode: str = Body(...), 
    subject: Optional[str] = Body(None),
    class_id: Optional[str] = Body(None),
    current_user: dict = Depends(get_current_active_user)
):
    """
    Strictly follows Learning Mode Rules with Department & Semester Control:
    1. SYLLABUS MODE: Teacher materials only, class, subject, department & semester specific.
    2. PERSONAL STUDY MODE: Student's own materials only.
    """
    role = current_user.get("role")
    user_email = current_user.get("email")
    user_class = current_user.get("year_class") or current_user.get("class_id")
    user_dept = current_user.get("department")
    user_sem = current_user.get("semester")
    
    # 1. MODE VALIDATION & SCOPE DETERMINATION
    if mode == "SYLLABUS MODE":
        target_class = class_id or user_class
        if not target_class:
            raise HTTPException(status_code=400, detail="Class association required for Syllabus Mode.")
    elif mode == "PERSONAL STUDY MODE":
        if role != "Student":
            raise HTTPException(status_code=403, detail="Personal Study Mode is for Students.")
    else:
        raise HTTPException(status_code=400, detail=f"Invalid learning mode: {mode}")

    # 2. CONTEXT RETRIEVAL WITH STRICT METADATA FILTERING
    context_text = ""
    sources = []
    
    filter_query = {}
    if mode == "SYLLABUS MODE":
        filter_query["context_type"] = {"$ne": "Personal"}
        filter_query["class_context"] = target_class
        # STRICT DEPARTMENT & SEMESTER ENFORCEMENT
        if role == "Student":
            if not user_dept or not user_sem:
                 raise HTTPException(status_code=403, detail="Profile incomplete. Department and Semester required.")
            filter_query["department"] = user_dept
            filter_query["semester"] = user_sem
            
        if subject:
            filter_query["subject"] = subject
    elif mode == "PERSONAL STUDY MODE":
        filter_query["context_type"] = "Personal"
        filter_query["uploaded_by"] = user_email
        
    # Standard DB query (No leak possible)
    cursor = documents_collection.find(filter_query)
    docs = await cursor.to_list(length=10) # Limit to 10 docs for context
    
    for doc in docs:
        context_text += f"\n--- Source: {doc.get('title')} (Subject: {doc.get('subject')}) ---\n{doc.get('extracted_text','')[:2000]}...\n"
        sources.append(doc.get('title'))
            
    if not context_text:
        context_text = "No relevant documents found within the allowed context for your department and semester."

    # 4. AI INFERENCE (Gemini)
    # The prompt already in prompts.py (SYSTEM_PROMPT) handles refusal and strictness
    full_prompt = f"{SYSTEM_PROMPT}\n\n[USER METADATA]\nDEPT: {user_dept}\nSEM: {user_sem}\n\n[CONTEXT]\n{context_text}\n\n[QUESTION]\n{query}"
    
    response_text = ai_service.generate_answer(full_prompt)

    return {"response": response_text, "sources": sources}
