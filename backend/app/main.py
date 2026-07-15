from fastapi import FastAPI, Depends, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import datetime
from database import engine, Base, get_db
import models
from adapters.slack_adapter import SlackAdapter
from dotenv import load_dotenv
from pathlib import Path
import os

# Tell Python EXACTLY where the .env file is
env_path = Path(__file__).parent / '.env'
load_dotenv(dotenv_path=env_path)

# Debug print to prove it's reading the file
print(f"--- MAIN.PY DEBUG: Token is {os.getenv('SLACK_BOT_TOKEN')} ---")

from fastapi import FastAPI, Depends, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import datetime
from database import engine, Base, get_db
import models
from adapters.slack_adapter import SlackAdapter

Base.metadata.create_all(bind=engine)
# ... rest of your code ...

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Unified HR Platform API")

# This allows your React frontend to talk to your backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

slack_adapter = SlackAdapter()

class EmployeeCreate(BaseModel):
    first_name: str
    last_name: str
    email: str
    role_template: str = "Engineer"

# --- Updated Background Task Logic ---
# --- Updated Background Task Logic ---
def process_provisioning(employee_id: str, email: str, role: str, db: Session):
    """This runs in the background when an employee is hired."""
    from adapters.base import ProvisioningResult, DeprovisioningResult
    import time
    
    # 1. Define Role Templates (Section 7 of your document)
    role_templates = {
        "Engineer": ["slack", "github", "google"],
        "Sales": ["slack", "google"], # Sales doesn't get GitHub!
        "Standard": ["slack", "google"]
    }
    
    # Get the apps based on the role passed from the frontend
    apps_to_provision = role_templates.get(role, role_templates["Standard"])
    
    for app_name in apps_to_provision:
        if app_name == "slack":
            result = slack_adapter.provision_user(employee_data={"email": email})
        else:
            # Simulate GitHub and Google taking 2 seconds
            time.sleep(2)
            result = ProvisioningResult(status="success", external_id=f"sim_{app_name}_id", message=f"Simulated {app_name} invite")
        
        # Log to Audit Trail
        audit = models.AuditTrail(
            action="PROVISION", target_employee=employee_id, app_name=app_name,
            status=result.status, details=result.message
        )
        db.add(audit)
        
        # Create Access Record if successful
        if result.status == "success":
            access = models.AccessRecord(
                employee_id=employee_id, app_name=app_name, external_id=result.external_id, is_active=True
            )
            db.add(access)
        db.commit()

def process_deprovisioning(employee_id: str, db: Session):
    """This runs in the background when an employee is fired."""
    from adapters.base import DeprovisioningResult
    access_records = db.query(models.AccessRecord).filter(
        models.AccessRecord.employee_id == employee_id,
        models.AccessRecord.is_active == True
    ).all()

    for record in access_records:
        if record.app_name == "slack":
            result = slack_adapter.deprovision_user(record.external_id)
        else:
            import time
            time.sleep(1)
            result = DeprovisioningResult(status="success", message=f"Simulated {record.app_name} deactivation")
            
        # Log to audit
        audit = models.AuditTrail(
            action="DEPROVISION", target_employee=employee_id, app_name=record.app_name,
            status=result.status, details=result.message
        )
        db.add(audit)

        if result.status == "success":
            record.is_active = False
            record.deprovisioned_at = datetime.utcnow()
            
    db.commit()
@app.post("/api/employees")
def hire_employee(emp: EmployeeCreate, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    db_employee = models.Employee(first_name=emp.first_name, last_name=emp.last_name, email=emp.email, role_template=emp.role_template)
    db.add(db_employee)
    db.commit()
    db.refresh(db_employee)
    background_tasks.add_task(process_provisioning, db_employee.id, db_employee.email, db_employee.role_template, db)
    return {"message": "Employee hired. Provisioning started.", "employee_id": db_employee.id}

@app.get("/api/employees")
def get_employees(db: Session = Depends(get_db)):
    employees = db.query(models.Employee).all()
    result = []
    for emp in employees:
        access = db.query(models.AccessRecord).filter(models.AccessRecord.employee_id == emp.id).all()
        result.append({
            "id": emp.id, "name": f"{emp.first_name} {emp.last_name}", "email": emp.email,
            "role": emp.role_template,
            "status": emp.status, "access": [{"app": a.app_name, "is_active": a.is_active} for a in access]
        })
    return result

@app.post("/api/employees/{employee_id}/offboard")
def offboard_employee(employee_id: str, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    emp = db.query(models.Employee).filter(models.Employee.id == employee_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    emp.status = "offboarded"
    db.commit()
    background_tasks.add_task(process_deprovisioning, employee_id, db)
    return {"message": "Offboarding started. Revoking access."}

@app.get("/api/audit")
def get_audit_trail(db: Session = Depends(get_db)):
    return db.query(models.AuditTrail).order_by(models.AuditTrail.timestamp.desc()).all()
from datetime import timedelta

@app.get("/api/security-flags")
def get_security_flags(db: Session = Depends(get_db)):
    """The Rippling Differentiator: Find offboarded employees with active access > 48 hours"""
    forty_eight_hours_ago = datetime.utcnow() - timedelta(hours=48)
    
    offboarded_emps = db.query(models.Employee).filter(models.Employee.status == "offboarded").all()
    flags = []
    
    for emp in offboarded_emps:
        active_access = db.query(models.AccessRecord).filter(
            models.AccessRecord.employee_id == emp.id,
            models.AccessRecord.is_active == True
        ).all()
        
        if active_access:
            is_overdue = any(
                (record.provisioned_at < forty_eight_hours_ago) 
                for record in active_access
            )
            
            if is_overdue:
                flags.append({
                    "employee_name": f"{emp.first_name} {emp.last_name}",
                    "email": emp.email,
                    "active_apps": [r.app_name for r in active_access],
                    "risk_level": "CRITICAL"
                })
                
    return {"flags": flags, "total_flags": len(flags)}
class FrappeWebhookPayload(BaseModel):
    first_name: str
    last_name: str
    email: str
    role_template: str = "Engineer"

@app.post("/api/webhook/frappe")
def receive_frappe_webhook(payload: FrappeWebhookPayload, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    """This endpoint receives webhooks directly from Frappe HR"""
    print(f"--- WEBHOOK RECEIVED FROM FRAPPE: {payload.email} ---")
    
    # Create employee in our DB
    db_employee = models.Employee(
        first_name=payload.first_name, 
        last_name=payload.last_name, 
        email=payload.email, 
        role_template=payload.role_template
    )
    db.add(db_employee)
    db.commit()
    db.refresh(db_employee)
    
    # Trigger the IT provisioning!
    background_tasks.add_task(process_provisioning, db_employee.id, db_employee.email, db_employee.role_template, db)
    
    return {"status": "success", "message": "Webhook received. Provisioning started."}