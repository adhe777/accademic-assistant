from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime
from bson import ObjectId

class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid objectid")
        return ObjectId(v)

    @classmethod
    def __get_pydantic_json_schema__(cls, core_schema, handler):
        json_schema = handler(core_schema)
        json_schema.update(type="string")
        return json_schema

class UserBase(BaseModel):
    username: str
    email: EmailStr
    role: str = "Student" # Student, Teacher, Admin

class UserCreate(UserBase):
    password: str
    # Profile fields
    full_name: Optional[str] = None
    department: Optional[str] = None
    semester: Optional[str] = None # Sem 1 to Sem 8
    roll_number: Optional[str] = None
    year_class: Optional[str] = None
    employee_id: Optional[str] = None

class UserInDB(UserBase):
    hashed_password: str
    is_active: bool = True
    department: Optional[str] = None
    semester: Optional[str] = None
    # Store ID Card path if needed, or verified status

class Token(BaseModel):
    access_token: str
    token_type: str
    user_id: str
    role: str
    email: str

class TokenData(BaseModel):
    email: Optional[str] = None

class DocumentCreate(BaseModel):
    title: str
    context_type: str # Syllabus, Personal
    department: Optional[str] = None
    semester: Optional[str] = None
    class_id: Optional[str] = None
    module: Optional[str] = None

