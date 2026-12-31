import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from auth_helper import token_required
from agents import orchestrator, vendor_onboarding, risk_assessment, procurement

agents_bp = Blueprint('agents', __name__)

@agents_bp.route('/onboarding', methods=['POST'])
@token_required
def vendor_onboarding_workflow(current_user):
    """Execute vendor onboarding AI agent"""
    data = request.json
    result = vendor_onboarding.execute(data)
    return jsonify(result)

@agents_bp.route('/risk-assessment', methods=['POST'])
@token_required
def risk_assessment_workflow(current_user):
    """Execute risk assessment AI agent"""
    data = request.json
    result = risk_assessment.execute(data)
    return jsonify(result)

@agents_bp.route('/procurement', methods=['POST'])
@token_required
def procurement_workflow(current_user):
    """Execute procurement AI agent"""
    data = request.json
    result = procurement.execute(data)
    return jsonify(result)

@agents_bp.route('/status', methods=['GET'])
@token_required
def get_agents_status(current_user):
    """Get status of all AI agents"""
    agents = [vendor_onboarding, risk_assessment, procurement]
    status = []
    
    for agent in agents:
        agent_status = orchestrator.get_agent_status(agent.name)
        status.append(agent_status)
    
    return jsonify({'agents': status})

@agents_bp.route('/<agent_name>/memory', methods=['GET'])
@token_required
def get_agent_memory(current_user, agent_name):
    """Get memory of a specific agent"""
    agent_map = {
        'vendor_onboarding': vendor_onboarding,
        'risk_assessment': risk_assessment,
        'procurement': procurement
    }
    
    if agent_name not in agent_map:
        return jsonify({'error': 'Agent not found'}), 404
    
    agent = agent_map[agent_name]
    memory = agent.get_memory(limit=20)
    
    return jsonify({'agent': agent_name, 'memory': memory, 'count': len(memory)})

@agents_bp.route('/workflows', methods=['GET'])
@token_required
def get_workflows(current_user):
    """Get available agent workflows"""
    workflows = list(orchestrator.workflows.keys())
    return jsonify({'workflows': workflows})

@agents_bp.route('/workflow/<workflow_name>/execute', methods=['POST'])
@token_required
def execute_workflow(current_user, workflow_name):
    """Execute a specific agent workflow"""
    data = request.json
    try:
        result = orchestrator.execute_workflow(workflow_name, data)
        return jsonify(result)
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
