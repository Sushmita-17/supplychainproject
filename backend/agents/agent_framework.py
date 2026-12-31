"""
AI Agent Framework for Supply Chain Management
Based on LangChain-style agent architecture
"""

from abc import ABC, abstractmethod
from typing import Dict, List, Any, Optional
from datetime import datetime
import json

class Agent(ABC):
    """Base class for all AI Agents"""
    
    def __init__(self, name: str, description: str):
        self.name = name
        self.description = description
        self.memory = []
        self.tools = []
    
    @abstractmethod
    def execute(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Execute the agent's primary task"""
        pass
    
    def add_to_memory(self, event: Dict[str, Any]):
        """Add event to agent memory"""
        event['timestamp'] = datetime.now().isoformat()
        self.memory.append(event)
        # Keep only last 100 events
        if len(self.memory) > 100:
            self.memory = self.memory[-100:]
    
    def get_memory(self, limit: int = 10) -> List[Dict[str, Any]]:
        """Retrieve recent memory"""
        return self.memory[-limit:]
    
    def register_tool(self, tool_name: str, tool_func):
        """Register a tool for the agent to use"""
        self.tools.append({'name': tool_name, 'func': tool_func})
    
    def use_tool(self, tool_name: str, *args, **kwargs) -> Any:
        """Use a registered tool"""
        for tool in self.tools:
            if tool['name'] == tool_name:
                return tool['func'](*args, **kwargs)
        raise ValueError(f"Tool {tool_name} not found")


class AgentWorkflow:
    """Orchestrates multiple agents in a workflow"""
    
    def __init__(self, name: str):
        self.name = name
        self.agents = []
        self.steps = []
        self.context = {}
    
    def add_agent(self, agent: Agent):
        """Add an agent to the workflow"""
        self.agents.append(agent)
    
    def add_step(self, agent_name: str, input_transformer=None, output_transformer=None):
        """Add a workflow step"""
        self.steps.append({
            'agent': agent_name,
            'input_transformer': input_transformer,
            'output_transformer': output_transformer
        })
    
    def execute(self, initial_input: Dict[str, Any]) -> Dict[str, Any]:
        """Execute the complete workflow"""
        self.context = initial_input.copy()
        results = {}
        
        for step in self.steps:
            agent = next((a for a in self.agents if a.name == step['agent']), None)
            if not agent:
                raise ValueError(f"Agent {step['agent']} not found in workflow")
            
            # Transform input if needed
            step_input = step['input_transformer'](self.context) if step['input_transformer'] else self.context
            
            # Execute agent
            step_output = agent.execute(step_input)
            
            # Transform output if needed
            if step['output_transformer']:
                step_output = step['output_transformer'](step_output)
            
            # Update context
            self.context.update(step_output)
            results[step['agent']] = step_output
            
            # Add to agent memory
            agent.add_to_memory({
                'workflow': self.name,
                'input': step_input,
                'output': step_output
            })
        
        return {
            'final_context': self.context,
            'step_results': results,
            'workflow_name': self.name
        }


class AgentOrchestrator:
    """Manages multiple agent workflows"""
    
    def __init__(self):
        self.workflows = {}
        self.agents = {}
    
    def register_agent(self, agent: Agent):
        """Register an agent"""
        self.agents[agent.name] = agent
    
    def register_workflow(self, workflow: AgentWorkflow):
        """Register a workflow"""
        self.workflows[workflow.name] = workflow
    
    def execute_workflow(self, workflow_name: str, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Execute a registered workflow"""
        if workflow_name not in self.workflows:
            raise ValueError(f"Workflow {workflow_name} not found")
        return self.workflows[workflow_name].execute(input_data)
    
    def get_agent_status(self, agent_name: str) -> Dict[str, Any]:
        """Get agent status and recent memory"""
        if agent_name not in self.agents:
            raise ValueError(f"Agent {agent_name} not found")
        agent = self.agents[agent_name]
        return {
            'name': agent.name,
            'description': agent.description,
            'memory_count': len(agent.memory),
            'recent_memory': agent.get_memory(5),
            'tools_count': len(agent.tools)
        }


# Global orchestrator instance
orchestrator = AgentOrchestrator()
