# models.py
from sqlalchemy import Column, String, Integer, DateTime, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
from database import Base

def generate_uuid():
    return str(uuid.uuid4())

class Employee(Base):
    __tablename__ = "employees"
    id = Column(String, primary_key=True, default=generate_uuid)
    first_name = Column(String, nullable=False)
    last_name = Column(String)
    email = Column(String, unique=True, nullable=False)
    role_template = Column(String, default="Standard")
    status = Column(String, default="active") # active, offboarded
    created_at = Column(DateTime, default=datetime.utcnow)
    access_records = relationship("AccessRecord", back_populates="employee")

class AccessRecord(Base):
    __tablename__ = "access_records"
    id = Column(String, primary_key=True, default=generate_uuid)
    employee_id = Column(String, ForeignKey("employees.id"))
    app_name = Column(String, nullable=False) # 'slack', 'github', 'google'
    external_id = Column(String) 
    is_active = Column(Boolean, default=True)
    provisioned_at = Column(DateTime, default=datetime.utcnow)
    deprovisioned_at = Column(DateTime, nullable=True)
    employee = relationship("Employee", back_populates="access_records")

class AuditTrail(Base):
    __tablename__ = "audit_trail"
    id = Column(Integer, primary_key=True, autoincrement=True)
    action = Column(String, nullable=False) # "PROVISION", "DEPROVISION"
    target_employee = Column(String, nullable=False)
    app_name = Column(String, nullable=False)
    status = Column(String, nullable=False) # "SUCCESS", "FAILED", "PENDING"
    timestamp = Column(DateTime, default=datetime.utcnow)
    details = Column(String)