# Project Report: AI-Powered Academic Assistant

## 1. Abstract
The **AI-Powered Academic Assistant** is a web-based platform designed to bridge the gap between rigid academic syllabi and personalized student learning styles. In traditional settings, students often struggle to align personal study notes with official curriculum standards. This system solves that problem by using **Artificial Intelligence (RAG - Retrieval Augmented Generation)** to provide context-aware answers.

The system supports three distinct modes:
1.  **Syllabus Mode**: Strictly answers based on teacher-uploaded official materials.
2.  **Personal Mode**: Generates simplified explanations using the student's own notes.

Key features include Role-Based Access Control (RBAC) for Admins, Teachers, and Students, an Admin approval workflow for security, and a Hybrid AI engine (Google Gemini + Local Fallback) for cost-effective and robust performance.

## 2. Technology Stack

### Frontend
-   **Framework**: React.js (Vite)
-   **Styling**: Tailwind CSS (for responsive, modern UI)
-   **State Management**: React Context API (AuthContext)
-   **HTTP Client**: Axios

### Backend
-   **Framework**: FastAPI (Python)
-   **Database**: MongoDB (NoSQL) via Motor (Async)
-   **AI Engine**:
    -   **Cloud**: Google Gemini Pro (Generation & Embeddings)
    -   **Local Fallback**: SentenceTransformers (`all-MiniLM-L6-v2`) + FAISS (Vector Store)
-   **Authentication**: JWT (JSON Web Tokens) with PBKDF2 hashing
-   **OCR**: `pypdf` for text extraction

## 3. Database Design

### Schema Overview
The system uses a Document-oriented database (MongoDB) with the following collections:

#### **Users Collection**
| Field | Type | Description |
| :--- | :--- | :--- |
| `_id` | ObjectId | Unique identifier |
| `email` | String | Unique login email |
| `hashed_password` | String | Encrypted password |
| `role` | String | Enum: "Student", "Teacher", "Admin" |
| `is_active` | Boolean | Account approval status |
| `classes` | Array[String] | List of class IDs/Names the user belongs to |
| `id_card` | String | Path to uploaded ID card image |

#### **Documents Collection**
| Field | Type | Description |
| :--- | :--- | :--- |
| `_id` | ObjectId | Unique identifier |
| `title` | String | Display title of the document |
| `type` | String | Enum: "Syllabus", "Personal" |
| `uploaded_by` | String | Email of the uploader |
| `class_context` | String | ID of the class this document belongs to |
| `extracted_text` | String | Full text content extracted via OCR |
| `path` | String | File system path |

## 4. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    USER ||--o{ DOCUMENT : uploads
    USER {
        string email
        string password
        string role
        boolean is_active
        string[] classes
    }
    DOCUMENT {
        string title
        string type
        string content
        string class_id
    }
    CLASS ||--|{ USER : enrolls
    CLASS ||--|{ DOCUMENT : contains
    CLASS {
        string class_name
        string department
    }
```

## 5. Data Flow Diagrams (DFD)

### Level 0: Context Diagram
```mermaid
flowchart LR
    Student((Student))
    Teacher((Teacher))
    Admin((Admin))
    
    System[AI Academic Assistant System]
    
    Student -- Uploads Notes / Asks Queries --> System
    Teacher -- Uploads Syllabus / Manages Materials --> System
    Admin -- Approves Users --> System
    
    System -- Contextual Answers --> Student
    System -- Dashboard Stats --> Teacher
    System -- User Lists --> Admin
```

### Level 1: System Flow
```mermaid
flowchart TD
    subgraph Authentication
        A[User Register] -->|Data + ID Card| B(Pending State)
        Admin -->|Approve| B
        B -->|Active| C[Login & Token Issue]
    end
    
    subgraph Content_Processing
        C -->|Upload File| D[OCR Service]
        D -->|Extract Text| E[Vector Database]
        E -->|Generate Embedding| F[(FAISS / Gemini)]
    end
    
    subgraph Query_Process
        Student -->|Ask Question| G[Query Engine]
        G -->|Fetch Context| F
        F -->|Retrieved Chunks| H[LLM (Gemini Pro)]
        H -->|Generate Answer| Student
    end
```
