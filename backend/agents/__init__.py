"""
AI Agents Package
"""

from agents.agent_framework import Agent, AgentWorkflow, AgentOrchestrator, orchestrator
from agents.vendor_onboarding_agent import VendorOnboardingAgent
from agents.risk_assessment_agent import RiskAssessmentAgent
from agents.procurement_agent import ProcurementAgent

# Initialize and register agents
vendor_onboarding = VendorOnboardingAgent()
risk_assessment = RiskAssessmentAgent()
procurement = ProcurementAgent()

orchestrator.register_agent(vendor_onboarding)
orchestrator.register_agent(risk_assessment)
orchestrator.register_agent(procurement)

# Create workflows
onboarding_workflow = AgentWorkflow("vendor_onboarding_workflow")
onboarding_workflow.add_agent(vendor_onboarding)
onboarding_workflow.add_step("vendor_onboarding")

orchestrator.register_workflow(onboarding_workflow)

__all__ = [
    'Agent',
    'AgentWorkflow', 
    'AgentOrchestrator',
    'orchestrator',
    'VendorOnboardingAgent',
    'RiskAssessmentAgent',
    'ProcurementAgent',
    'vendor_onboarding',
    'risk_assessment',
    'procurement'
]
