from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from fastapi.security import OAuth2PasswordRequestForm
from datetime import timedelta
from database import users_collection
from models import UserCreate, Token, UserInDB
from auth import get_password_hash, create_access_token, verify_password, ACCESS_TOKEN_EXPIRE_MINUTES, get_current_active_user
import shutil
import os

router = APIRouter()

@router.post("/register", response_model=Token)
async def register(
    username: str = Form(...),
    email: str = Form(...),
    password: str = Form(...),
    role: str = Form("Student"),
    full_name: str = Form(None),
    department: str = Form(None),
    roll_number: str = Form(None),
    year_class: str = Form(None),
    employee_id: str = Form(None),
    file: UploadFile = File(None) # ID Card
):
    # Check if user exists
    existing_user = await users_collection.find_one({"email": email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed_password = get_password_hash(password)
    
    # Store ID Card if provided
    id_card_path = None
    if file:
        os.makedirs("uploads/id_cards", exist_ok=True)
        id_card_path = f"uploads/id_cards/{file.filename}"
        with open(id_card_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

    # Set is_active to False by default, unless the role is Admin
    is_active_status = False
    if role == "Admin":
         is_active_status = True

    user_data = {
        "username": username,
        "email": email,
        "role": role,
        "hashed_password": hashed_password,
        "full_name": full_name,
        "department": department,
        "roll_number": roll_number,
        "year_class": year_class,
        "employee_id": employee_id,
        "id_card": id_card_path,
        "is_active": is_active_status
    }
    
    result = await users_collection.insert_one(user_data)
    
    # Generate Token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": email, "role": role}, expires_delta=access_token_expires
    )
    
    # Note: Even if we return a token here, subsequent logins will fail if inactive.
    # The frontend should ideally redirect to a "Pending Approval" page.
    
    return {"access_token": access_token, "token_type": "bearer", "user_id": str(result.inserted_id), "role": role, "email": email}

@router.post("/token", response_model=Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends()):
    # OAuth2 spec uses 'username' field, we treat it as email primarily or try both
    user = await users_collection.find_one({"email": form_data.username})
    
    if not user:
         user = await users_collection.find_one({"username": form_data.username})
         
    if not user or not verify_password(form_data.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.get("is_active", False):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Account pending approval. Please contact administrator."
        )

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["email"], "role": user["role"]}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer", "user_id": str(user["_id"]), "role": user["role"], "email": user["email"]}

@router.get("/me")
async def read_users_me(current_user: dict = Depends(get_current_active_user)):
    # Return user profile including classes if we had a Classes Management system
    # For now, return basic info and dummy classes for the frontend to work if not present
    # Convert ObjectId to str
    current_user["_id"] = str(current_user["_id"])
    if "classes" not in current_user:
        current_user["classes"] = ["Class A", "Class B"] # Dummy classes for demo until Class management is fully implemented
    return current_user

# Admin Endpoints

@router.get("/pending-users")
async def get_pending_users(current_user: dict = Depends(get_current_active_user)):
    if current_user["role"] != "Admin":
         raise HTTPException(status_code=403, detail="Not authorized")
    
    users_cursor = users_collection.find({"is_active": False})
    users = await users_cursor.to_list(length=100)
    for u in users:
        u["_id"] = str(u["_id"])
        # Map fields for frontend
        u["id"] = u["_id"]
        u["name"] = u.get("full_name", u["username"])
        u["status"] = "Pending"
        u["id_card_path"] = u.get("id_card", "")
        
    return users

from bson import ObjectId

@router.put("/approve/{user_id}")
async def approve_user(user_id: str, current_user: dict = Depends(get_current_active_user)):
    if current_user["role"] != "Admin":
         raise HTTPException(status_code=403, detail="Not authorized")
         
    result = await users_collection.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"is_active": True}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
        
    return {"message": "User approved"}

@router.put("/reject/{user_id}")
async def reject_user(user_id: str, current_user: dict = Depends(get_current_active_user)):
    if current_user["role"] != "Admin":
         raise HTTPException(status_code=403, detail="Not authorized")
    
    # We could delete or mark rejected. Deleting for now as rejection.
    result = await users_collection.delete_one({"_id": ObjectId(user_id)})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
        
    return {"message": "User rejected and removed"}
