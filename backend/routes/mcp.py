import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from flask import Blueprint, request, jsonify
from auth_helper import token_required
from mcp_server import mcp_server
from middleware import require_api_key, audit_log

mcp_bp = Blueprint('mcp', __name__)

@mcp_bp.route('/info', methods=['GET'])
@token_required
def get_mcp_info(current_user):
    """Get MCP server information for handshake"""
    return jsonify(mcp_server.get_server_info())

@mcp_bp.route('/tools', methods=['GET'])
@token_required
def list_tools(current_user):
    """List available MCP tools"""
    tools = [
        {
            "name": tool["name"],
            "description": tool["description"],
            "inputSchema": tool["inputSchema"]
        }
        for tool in mcp_server.tools.values()
    ]
    return jsonify({"tools": tools})

@mcp_bp.route('/tools/<tool_name>', methods=['POST'])
@token_required
@require_api_key
@audit_log('mcp_tool_call')
def call_tool(current_user, tool_name):
    """Call an MCP tool"""
    arguments = request.json or {}
    result = mcp_server.handle_tool_call(tool_name, arguments)
    return jsonify(result)

@mcp_bp.route('/resources', methods=['GET'])
@token_required
def list_resources(current_user):
    """List available MCP resources"""
    resources = [
        {
            "uri": resource["uri"],
            "name": resource["name"],
            "description": resource["description"]
        }
        for resource in mcp_server.resources.values()
    ]
    return jsonify({"resources": resources})

@mcp_bp.route('/resources/<path:uri>', methods=['GET'])
@token_required
@require_api_key
def get_resource(current_user, uri):
    """Get an MCP resource"""
    result = mcp_server.handle_resource_request(uri)
    return jsonify(result)

@mcp_bp.route('/prompts', methods=['GET'])
@token_required
def list_prompts(current_user):
    """List available MCP prompts"""
    prompts = [
        {
            "name": prompt["name"],
            "description": prompt["description"],
            "arguments": prompt["arguments"]
        }
        for prompt in mcp_server.prompts.values()
    ]
    return jsonify({"prompts": prompts})

@mcp_bp.route('/prompts/<prompt_name>', methods=['POST'])
@token_required
@require_api_key
def get_prompt(current_user, prompt_name):
    """Get an MCP prompt"""
    arguments = request.json or {}
    result = mcp_server.handle_prompt_request(prompt_name, arguments)
    return jsonify(result)
