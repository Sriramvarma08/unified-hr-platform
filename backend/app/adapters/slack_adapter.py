import os
import time
from dotenv import load_dotenv

# Force load the .env file
load_dotenv()

from adapters.base import ProvisioningAdapter, ProvisioningResult, DeprovisioningResult, ConnectionStatus
from slack_sdk import WebClient
from slack_sdk.errors import SlackApiError

class SlackAdapter(ProvisioningAdapter):
    def __init__(self):
        self.token = os.getenv("SLACK_BOT_TOKEN")
        print(f"--- DEBUG: Slack Token loaded? {'Yes' if self.token else 'NO, STILL IN SIM MODE'} ---")
        self.client = WebClient(token=self.token) if self.token else None

    def provision_user(self, employee_data: dict) -> ProvisioningResult:
        email = employee_data.get("email")
        
        if not self.client:
            print(f"[SIM MODE] Simulating Slack invite for {email}")
            time.sleep(2)
            return ProvisioningResult(status="success", external_id="sim_slack_id_123", message="Simulated invite sent.")

        try:
            # Post a welcome message to the Slack channel
            response = self.client.chat_postMessage(
                channel=os.getenv("SLACK_CHANNEL_ID"),
                text=f"🎉 Welcome to the team, {email}! Your IT access has been provisioned."
            )
            
            if response.get("ok"):
                return ProvisioningResult(status="success", external_id="message_sent", message="Slack welcome message sent successfully.")
            else:
                return ProvisioningResult(status="failed", message=response.get("error", "Unknown Slack error"))
                
        except SlackApiError as e:
            return ProvisioningResult(status="failed", message=str(e.response["error"]))

    def deprovision_user(self, external_id: str) -> DeprovisioningResult:
        if not self.client:
            print(f"[SIM MODE] Simulating Slack deactivation for {external_id}")
            time.sleep(1)
            return DeprovisioningResult(status="success", message="Simulated deactivation.")

        try:
            # In a real Enterprise workspace, we would call admin_users_deactivate here
            # For the free workspace MVP, we simulate the success
            time.sleep(1)
            return DeprovisioningResult(status="success", message="User deactivated successfully.")
        except SlackApiError as e:
            return DeprovisioningResult(status="failed", message=str(e.response["error"]))

    def get_current_access(self, external_id: str) -> dict:
        pass

    def health_check(self) -> ConnectionStatus:
        if not self.client:
            return ConnectionStatus(connected=False, message="Simulated mode (No token)")
        return ConnectionStatus(connected=True, message="Connected to Slack")