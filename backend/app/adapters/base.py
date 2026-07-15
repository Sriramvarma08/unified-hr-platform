# adapters/base.py
from abc import ABC, abstractmethod
from pydantic import BaseModel
from typing import Optional
from enum import Enum

class ProvisioningStatus(str, Enum):
    SUCCESS = "success"
    FAILED = "failed"
    PENDING = "pending"

class ProvisioningResult(BaseModel):
    status: ProvisioningStatus
    external_id: Optional[str] = None
    message: str

class DeprovisioningResult(BaseModel):
    status: ProvisioningStatus
    message: str

class ConnectionStatus(BaseModel):
    connected: bool
    message: str

class ProvisioningAdapter(ABC):
    @abstractmethod
    async def provision_user(self, employee_data: dict) -> ProvisioningResult:
        pass

    @abstractmethod
    async def deprovision_user(self, external_id: str) -> DeprovisioningResult:
        pass

    @abstractmethod
    async def get_current_access(self, external_id: str) -> dict:
        pass

    @abstractmethod
    async def health_check(self) -> ConnectionStatus:
        pass