
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from fpdf import FPDF
import os

# --- Diagram Generation Functions ---

def draw_dfd_l0(filename):
    fig, ax = plt.subplots(figsize=(10, 6))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 8)
    ax.axis('off')

    # Central System
    circle = patches.Circle((6, 4), 1.5, edgecolor='black', facecolor='white', linewidth=1.5)
    ax.add_patch(circle)
    ax.text(6, 4, "AI Academic\nAssistant\nSystem", ha='center', va='center', fontsize=10, fontweight='bold')

    # External Entities
    entities = [
        {"name": "Administrator", "pos": (1, 4), "req": "Config/Auth", "res": "Status"},
        {"name": "Teacher", "pos": (11, 6), "req": "Upload/Manage", "res": "Ack/Data"},
        {"name": "Student", "pos": (11, 2), "req": "Access/Quiz", "res": "Content"}
    ]

    for entity in entities:
        x, y = entity["pos"]
        # Entity Box
        rect = patches.Rectangle((x-1.5, y-0.5), 3, 1, edgecolor='black', facecolor='white', linewidth=1.5)
        ax.add_patch(rect)
        ax.text(x, y, entity["name"], ha='center', va='center', fontsize=10, fontweight='bold')

        # Arrows (Bidirectional)
        # To System
        if x < 6:
            ax.annotate("", xy=(4.5, 4), xytext=(x+1.5, y), arrowprops=dict(arrowstyle="->"))
            ax.text(3, y+0.2, "request", fontsize=8)
            ax.annotate("", xy=(x+1.5, y-0.2), xytext=(4.5, 4-0.2), arrowprops=dict(arrowstyle="->"))
            ax.text(3, y-0.4, "response", fontsize=8)
        else:
            ax.annotate("", xy=(7.5, 4 + (1 if y>4 else -1)*0.5), xytext=(x-1.5, y), arrowprops=dict(arrowstyle="<-")) # System to Entity
            ax.text(9, y + (0.3 if y>4 else -0.3), "response", fontsize=8, ha='center')
            
            ax.annotate("", xy=(7.5, 4 + (1 if y>4 else -1)*0.2), xytext=(x-1.5, y-0.2), arrowprops=dict(arrowstyle="->")) # Entity to System
            ax.text(9, y + (-0.3 if y>4 else 0.3), "request", fontsize=8, ha='center')

    plt.tight_layout()
    plt.savefig(filename, dpi=300, bbox_inches='tight')
    plt.close()

def draw_dfd_l1_admin(filename):
    """Level 1: Admin - Login branching to managements"""
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 15)
    ax.set_ylim(0, 10)
    ax.axis('off')

    # Entity: Admin
    ax.add_patch(patches.Rectangle((0.5, 4.5), 2.5, 1, fill=False))
    ax.text(1.75, 5, "Administrator", ha='center', va='center', fontweight='bold')

    # Process: Login
    ax.add_patch(patches.Circle((5, 5), 0.8, fill=False))
    ax.text(5, 5, "Login", ha='center', va='center')

    # Arrow: Admin -> Login
    ax.annotate("", xy=(4.2, 5), xytext=(3, 5), arrowprops=dict(arrowstyle="->"))
    ax.text(3.6, 5.2, "Credentials", fontsize=8, ha='center')

    # Processes
    procs = [
        {"name": "Manage Users", "y": 8},
        {"name": "Manage Content", "y": 6},
        {"name": "Manage Feedback", "y": 4},
        {"name": "System Config", "y": 2}
    ]

    for p in procs:
        # Branch Arrow
        ax.annotate("", xy=(7.2, p["y"]), xytext=(5.8, 5), arrowprops=dict(arrowstyle="->"))
        
        # Process Oval
        ax.add_patch(patches.Ellipse((8, p["y"]), 2.5, 1.2, fill=False))
        ax.text(8, p["y"], p["name"], ha='center', va='center', fontsize=9)

        # Data Store (Open Rect)
        ds_y = p["y"]
        ax.add_patch(patches.Rectangle((11, ds_y-0.4), 2.5, 0.8, fill=False, edgecolor='black'))
        # Line to make it look like open ended? Or just a box with "D1"
        ax.text(11.2, ds_y, "D"+str(procs.index(p)+1), fontsize=8, fontweight='bold')
        ax.text(12.25, ds_y, p["name"].split(" ")[1]+" DB", ha='center', va='center', fontsize=8)
        
        # Interaction Arrow
        ax.annotate("", xy=(11, ds_y), xytext=(9.25, ds_y), arrowprops=dict(arrowstyle="<->"))

    plt.tight_layout()
    plt.savefig(filename, dpi=300)
    plt.close()

def draw_dfd_l1_teacher(filename):
    """Level 1.2: Teacher - Login -> 2 processes"""
    fig, ax = plt.subplots(figsize=(10, 6))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 6)
    ax.axis('off')

    # Entity
    ax.add_patch(patches.Rectangle((0.5, 2.5), 2, 1, fill=False))
    ax.text(1.5, 3, "Teacher", ha='center', va='center', fontweight='bold')

    # Login
    ax.add_patch(patches.Circle((4, 3), 0.8, fill=False))
    ax.text(4, 3, "Login", ha='center', va='center')
    ax.annotate("", xy=(3.2, 3), xytext=(2.5, 3), arrowprops=dict(arrowstyle="->"))

    # Processes
    procs = [
        {"name": "Upload\nMaterials", "y": 4.5},
        {"name": "View\nAnalytics", "y": 1.5}
    ]
    for p in procs:
        # Arrow
        ax.annotate("", xy=(6, p["y"]), xytext=(4.8, 3), arrowprops=dict(arrowstyle="->"))
        # Oval
        ax.add_patch(patches.Ellipse((7, p["y"]), 2, 1.2, fill=False))
        ax.text(7, p["y"], p["name"], ha='center', va='center', fontsize=9)
        # Store
        ax.add_patch(patches.Rectangle((9.5, p["y"]-0.4), 2, 0.8, fill=False))
        ax.text(10.5, p["y"], "DB", ha='center', va='center')
        ax.annotate("", xy=(9.5, p["y"]), xytext=(8, p["y"]), arrowprops=dict(arrowstyle="<->"))

    plt.tight_layout()
    plt.savefig(filename, dpi=300)
    plt.close()

def draw_dfd_l1_student(filename):
    """Level 1.3: Student - Login -> 2 processes"""
    fig, ax = plt.subplots(figsize=(10, 6))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 6)
    ax.axis('off')

    # Entity
    ax.add_patch(patches.Rectangle((0.5, 2.5), 2, 1, fill=False))
    ax.text(1.5, 3, "Student", ha='center', va='center', fontweight='bold')

    # Login
    ax.add_patch(patches.Circle((4, 3), 0.8, fill=False))
    ax.text(4, 3, "Login", ha='center', va='center')
    ax.annotate("", xy=(3.2, 3), xytext=(2.5, 3), arrowprops=dict(arrowstyle="->"))

    # Processes
    procs = [
        {"name": "Access\nContent", "y": 4.5},
        {"name": "Take\nQuiz", "y": 1.5}
    ]
    for p in procs:
        # Arrow
        ax.annotate("", xy=(6, p["y"]), xytext=(4.8, 3), arrowprops=dict(arrowstyle="->"))
        # Oval
        ax.add_patch(patches.Ellipse((7, p["y"]), 2, 1.2, fill=False))
        ax.text(7, p["y"], p["name"], ha='center', va='center', fontsize=9)
        # Store
        ax.add_patch(patches.Rectangle((9.5, p["y"]-0.4), 2, 0.8, fill=False))
        ax.text(10.5, p["y"], "DB", ha='center', va='center')
        ax.annotate("", xy=(9.5, p["y"]), xytext=(8, p["y"]), arrowprops=dict(arrowstyle="<->"))

    plt.tight_layout()
    plt.savefig(filename, dpi=300)
    plt.close()

def draw_erd(filename):
    """Chen ER Diagram"""
    fig, ax = plt.subplots(figsize=(12, 10))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 10)
    ax.axis('off')

    # Entities (Rects)
    entities = {
        "User": (6, 8),
        "Document": (3, 5),
        "QuizResult": (9, 5),
        "Subject": (6, 2),
        "Department": (10, 2)
    }

    # Draw Entities
    for name, (x, y) in entities.items():
        ax.add_patch(patches.Rectangle((x-1, y-0.5), 2, 1, fill=False, edgecolor='black', linewidth=1.5))
        ax.text(x, y, name, ha='center', va='center', fontweight='bold')

    # Relationships (Diamonds)
    rels = [
        {"name": "Uploads", "src": "User", "dst": "Document", "pos": (4.5, 6.5)},
        {"name": "Scores", "src": "User", "dst": "QuizResult", "pos": (7.5, 6.5)},
        {"name": "Belongs", "src": "Document", "dst": "Subject", "pos": (4.5, 3.5)},
        {"name": "Topics", "src": "QuizResult", "dst": "Subject", "pos": (7.5, 3.5)},
        {"name": "In Dept", "src": "Subject", "dst": "Department", "pos": (8, 2)} # Line connection
    ]
    
    # Custom for Subject-Dept (Classification)
    ax.add_patch(patches.Polygon([[8, 2.5], [8.5, 2], [8, 1.5], [7.5, 2]], fill=False, edgecolor='black'))
    ax.text(8, 2, "Has", fontsize=8, ha='center', va='center')
    ax.plot([7, 7.5], [2, 2], 'k-') # Subj -> Diamond
    ax.plot([8.5, 9], [2, 2], 'k-') # Diamond -> Dept

    for r in rels:
        if r["name"] == "In Dept": continue 
        rx, ry = r["pos"]
        # Diamond
        ax.add_patch(patches.Polygon([[rx, ry+0.5], [rx+0.5, ry], [rx, ry-0.5], [rx-0.5, ry]], fill=False, edgecolor='black'))
        ax.text(rx, ry, r["name"], fontsize=8, ha='center', va='center')
        
        # Lines
        src_pos = entities[r["src"]]
        dst_pos = entities[r["dst"]]
        ax.plot([src_pos[0], rx], [src_pos[1]-0.5, ry+0.5], 'k-', lw=0.5) # Roughly
        ax.plot([dst_pos[0], rx], [dst_pos[1]+0.5, ry-0.5], 'k-', lw=0.5)
    
    # Attributes (Ovals) - Simplified for clarity
    # User Attributes
    attrs = [
        ("UserID", (5, 9)), ("Name", (6, 9.2)), ("Email", (7, 9))
    ]
    for aname, (ax_pos, ay_pos) in attrs:
        ax.add_patch(patches.Ellipse((ax_pos, ay_pos), 1.2, 0.6, fill=False))
        ax.text(ax_pos, ay_pos, aname, fontsize=7, ha='center', va='center')
        ax.plot([ax_pos, 6], [ay_pos-0.3, 8.5], 'k-', lw=0.5)

    plt.tight_layout()
    plt.savefig(filename, dpi=300)
    plt.close()

# --- PDF Generation ---

class ProjectPDF(FPDF):
    def header(self):
        self.set_font('Arial', 'B', 15)
        self.cell(0, 10, 'Project Abstract & Design Documentation', 0, 1, 'C')
        self.ln(5)

    def footer(self):
        self.set_y(-15)
        self.set_font('Arial', 'I', 8)
        self.cell(0, 10, 'Page ' + str(self.page_no()), 0, 0, 'C')

    def chapter_title(self, title):
        self.set_font('Arial', 'B', 12)
        self.set_fill_color(200, 220, 255)
        self.cell(0, 6, title, 0, 1, 'L', 1)
        self.ln(4)

    def chapter_body(self, body):
        self.set_font('Arial', '', 11)
        self.multi_cell(0, 5, body)
        self.ln()

    def image_section(self, image_path, title):
        self.add_page()
        self.chapter_title(title)
        self.image(image_path, x=10, w=190)

    def table_section(self, table_name, description, data_rows):
        self.chapter_title(f"TABLE NAME: {table_name}")
        self.set_font('Arial', 'I', 10)
        self.multi_cell(0, 5, f"Description: {description}")
        self.ln(2)
        
        # Header
        self.set_font('Arial', 'B', 10)
        self.cell(15, 7, "Sl no", 1)
        self.cell(40, 7, "Field", 1)
        self.cell(35, 7, "Type", 1)
        self.cell(100, 7, "Description", 1)
        self.ln()
        
        # Rows
        self.set_font('Arial', '', 10)
        for row in data_rows:
            self.cell(15, 7, str(row[0]), 1)
            self.cell(40, 7, row[1], 1)
            self.cell(35, 7, row[2], 1)
            self.multi_cell(100, 7, row[3], 1) # Note: multi_cell might break layout if not careful with x/y
            # Simplified for robustness: cell with abbreviation if too long, or use simple cell
            # Reverting to cell for simple text
            # To handle multiline description properly in a grid is complex in FPDF basic usage
            # I will ensure short descriptions or just use cell.
            # Actually, standard cell doesn't wrap. The description might be long.
            # I'll stick to short descriptions for safety.
        self.ln(5)

def generate_pdf():
    # 1. Enhance Abstract Text
    abstract_text = (
        "Project Abstract: AI-Powered Academic Assistant System\n\n"
        "The AI-Powered Academic Assistant System is a comprehensive platform designed to streamline the educational workflow "
        "for students, teachers, and administrators. By leveraging artificial intelligence, the system offers personalized "
        "document management, automated assessment processing, and intelligent data retrieval.\n\n"
        "Key functionalities include a secure, role-based access control system that ensures data integrity across user types. "
        "Students can capitalize on AI-driven quizzes and content interaction, while teachers benefit from efficient upload "
        "mechanisms and analytical insights into student performance. Administrators maintain oversight through a centralized "
        "configuration dashboard.\n\n"
        "This document details the architectural blueprint of the system, including Data Flow Diagrams (Leveled), "
        "Entity Relationship Models, and rigorous Database Schema definitions."
    )

    pdf = ProjectPDF()
    pdf.add_page()
    pdf.chapter_title("1. Project Abstract")
    pdf.chapter_body(abstract_text)

    # 2. Database Tables
    tables = [
        ("tbl_users", "Stores user credentials and role information.", [
            (1, "user_id", "INT", "Primary Key, Unique ID"),
            (2, "username", "VARCHAR(50)", "User's full name"),
            (3, "email", "VARCHAR(100)", "Unique email address"),
            (4, "password_hash", "VARCHAR(255)", "Encrypted password"),
            (5, "role", "ENUM", "Role: 'Student','Teacher','Admin'")
        ]),
        ("tbl_documents", "Stores uploaded academic materials.", [
            (1, "doc_id", "INT", "Primary Key"),
            (2, "title", "VARCHAR(200)", "Document Title"),
            (3, "file_path", "VARCHAR(255)", "Path to stored file"),
            (4, "user_id", "INT", "Foreign Key -> tbl_users(id)"),
            (5, "subject_id", "INT", "Foreign Key -> tbl_subjects(id)")
        ]),
        ("tbl_subjects", "Academic subjects catalog.", [
            (1, "subject_id", "INT", "Primary Key"),
            (2, "name", "VARCHAR(100)", "Subject Name (e.g. Physics)"),
            (3, "code", "VARCHAR(20)", "Subject Code"),
            (4, "dept_id", "INT", "Foreign Key -> tbl_departments(id)")
        ]),
        ("tbl_quiz_results", "Stores student quiz performance.", [
            (1, "quiz_id", "INT", "Primary Key"),
            (2, "score", "FLOAT", "Marks obtained"),
            (3, "user_id", "INT", "Foreign Key -> tbl_users(id)"),
            (4, "date_taken", "DATETIME", "Timestamp of quiz")
        ])
    ]

    pdf.add_page()
    pdf.chapter_title("2. Database Design")
    for name, desc, rows in tables:
        pdf.table_section(name, desc, rows)

    # 3. Diagrams
    # Generate Images first
    draw_dfd_l0("dfd_l0.png")
    draw_dfd_l1_admin("dfd_l1.png")
    draw_dfd_l1_teacher("dfd_l1_teacher.png")
    draw_dfd_l1_student("dfd_l1_student.png")
    draw_erd("er_diagram.png")

    pdf.image_section("er_diagram.png", "3. Entity Relationship Diagram (Chen Model)")
    pdf.image_section("dfd_l0.png", "4. Data Flow Diagram - Level 0 (Context)")
    pdf.image_section("dfd_l1.png", "5. DFD Level 1 - Primary (Administrator)")
    pdf.image_section("dfd_l1_teacher.png", "6. DFD Level 1.2 - Secondary (Teacher)")
    pdf.image_section("dfd_l1_student.png", "7. DFD Level 1.3 - Tertiary (Student)")

    pdf.output("AI_Academic_Assistant_Project_Abstract.pdf")
    print("PDF Generated Successfully")

if __name__ == "__main__":
    generate_pdf()
