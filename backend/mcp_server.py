"""
MCP (Model Context Protocol) Server Implementation
Enables AI models to interact with the supply chain system
"""

import sys
import os
import json
from typing import Dict, List, Any, Optional
from datetime import datetime

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from db import query

class MCPServer:
    """MCP Server for Supply Chain Management"""
    
    def __init__(self, name: str = "supplychain-mcp", version: str = "1.0.0"):
        self.name = name
        self.version = version
        self.tools = {}
        self.resources = {}
        self.prompts = {}
        
        # Register default tools
        self._register_default_tools()
    
    def _register_default_tools(self):
        """Register default MCP tools"""
        self.register_tool(
            name="get_vendor",
            description="Get vendor information by ID or vendor number",
            parameters={
                "type": "object",
                "properties": {
                    "vendor_id": {"type": "integer", "description": "Vendor ID"},
                    "vendor_number": {"type": "string", "description": "Vendor number"}
                },
                "oneOf": [
                    {"required": ["vendor_id"]},
                    {"required": ["vendor_number"]}
                ]
            },
            handler=self._get_vendor
        )
        
        self.register_tool(
            name="list_vendors",
            description="List all vendors with optional filters",
            parameters={
                "type": "object",
                "properties": {
                    "status": {"type": "string", "enum": ["Active", "Blocked", "Prospect", "Inactive"]},
                    "vendor_group": {"type": "string"},
                    "limit": {"type": "integer", "default": 50}
                }
            },
            handler=self._list_vendors
        )
        
        self.register_tool(
            name="create_vendor",
            description="Create a new vendor",
            parameters={
                "type": "object",
                "properties": {
                    "company_name": {"type": "string"},
                    "primary_contact_name": {"type": "string"},
                    "primary_contact_email": {"type": "string"},
                    "primary_contact_phone": {"type": "string"},
                    "vendor_group": {"type": "string", "default": "Material"},
                    "payment_terms": {"type": "string", "default": "Net 30"},
                    "lead_time_days": {"type": "integer", "default": 7}
                },
                "required": ["company_name"]
            },
            handler=self._create_vendor
        )
        
        self.register_tool(
            name="update_vendor",
            description="Update vendor information",
            parameters={
                "type": "object",
                "properties": {
                    "vendor_id": {"type": "integer"},
                    "company_name": {"type": "string"},
                    "primary_contact_email": {"type": "string"},
                    "vendor_status": {"type": "string", "enum": ["Active", "Blocked", "Prospect", "Inactive"]},
                    "quality_rating": {"type": "number"}
                },
                "required": ["vendor_id"]
            },
            handler=self._update_vendor
        )
        
        self.register_tool(
            name="assess_vendor_risk",
            description="Assess risk score for a vendor",
            parameters={
                "type": "object",
                "properties": {
                    "vendor_id": {"type": "integer"}
                },
                "required": ["vendor_id"]
            },
            handler=self._assess_vendor_risk
        )
        
        self.register_tool(
            name="get_vendor_contacts",
            description="Get contacts for a vendor",
            parameters={
                "type": "object",
                "properties": {
                    "vendor_id": {"type": "integer"}
                },
                "required": ["vendor_id"]
            },
            handler=self._get_vendor_contacts
        )
        
        self.register_tool(
            name="add_vendor_contact",
            description="Add a contact to a vendor",
            parameters={
                "type": "object",
                "properties": {
                    "vendor_id": {"type": "integer"},
                    "contact_name": {"type": "string"},
                    "email": {"type": "string"},
                    "phone": {"type": "string"}
                },
                "required": ["vendor_id", "contact_name"]
            },
            handler=self._add_vendor_contact
        )
    
    def register_tool(self, name: str, description: str, parameters: Dict, handler):
        """Register a new MCP tool"""
        self.tools[name] = {
            "name": name,
            "description": description,
            "inputSchema": parameters,
            "handler": handler
        }
    
    def register_resource(self, name: str, uri: str, description: str, handler):
        """Register a new MCP resource"""
        self.resources[uri] = {
            "name": name,
            "uri": uri,
            "description": description,
            "handler": handler
        }
    
    def register_prompt(self, name: str, description: str, arguments: Dict, handler):
        """Register a new MCP prompt"""
        self.prompts[name] = {
            "name": name,
            "description": description,
            "arguments": arguments,
            "handler": handler
        }
    
    def handle_tool_call(self, tool_name: str, arguments: Dict) -> Dict[str, Any]:
        """Handle a tool call from an AI model"""
        if tool_name not in self.tools:
            return {
                "error": f"Tool '{tool_name}' not found",
                "available_tools": list(self.tools.keys())
            }
        
        tool = self.tools[tool_name]
        try:
            result = tool["handler"](arguments)
            return {
                "success": True,
                "result": result,
                "tool": tool_name
            }
        except Exception as e:
            return {
                "success": False,
                "error": str(e),
                "tool": tool_name
            }
    
    def handle_resource_request(self, uri: str) -> Dict[str, Any]:
        """Handle a resource request from an AI model"""
        if uri not in self.resources:
            return {
                "error": f"Resource '{uri}' not found",
                "available_resources": list(self.resources.keys())
            }
        
        resource = self.resources[uri]
        try:
            result = resource["handler"]()
            return {
                "success": True,
                "result": result,
                "uri": uri
            }
        except Exception as e:
            return {
                "success": False,
                "error": str(e),
                "uri": uri
            }
    
    def handle_prompt_request(self, prompt_name: str, arguments: Dict) -> Dict[str, Any]:
        """Handle a prompt request from an AI model"""
        if prompt_name not in self.prompts:
            return {
                "error": f"Prompt '{prompt_name}' not found",
                "available_prompts": list(self.prompts.keys())
            }
        
        prompt = self.prompts[prompt_name]
        try:
            result = prompt["handler"](arguments)
            return {
                "success": True,
                "result": result,
                "prompt": prompt_name
            }
        except Exception as e:
            return {
                "success": False,
                "error": str(e),
                "prompt": prompt_name
            }
    
    def get_server_info(self) -> Dict[str, Any]:
        """Get server information for MCP handshake"""
        return {
            "name": self.name,
            "version": self.version,
            "tools": [
                {
                    "name": tool["name"],
                    "description": tool["description"],
                    "inputSchema": tool["inputSchema"]
                }
                for tool in self.tools.values()
            ],
            "resources": [
                {
                    "uri": resource["uri"],
                    "name": resource["name"],
                    "description": resource["description"]
                }
                for resource in self.resources.values()
            ],
            "prompts": [
                {
                    "name": prompt["name"],
                    "description": prompt["description"],
                    "arguments": prompt["arguments"]
                }
                for prompt in self.prompts.values()
            ]
        }
    
    # Tool Handlers
    
    def _get_vendor(self, args: Dict) -> Dict:
        """Get vendor by ID or number"""
        vendor_id = args.get("vendor_id")
        vendor_number = args.get("vendor_number")
        
        if vendor_id:
            vendor = query("SELECT * FROM vendors WHERE id = %s AND is_active = TRUE", (vendor_id,), fetchone=True)
        elif vendor_number:
            vendor = query("SELECT * FROM vendors WHERE vendor_number = %s AND is_active = TRUE", (vendor_number,), fetchone=True)
        else:
            return {"error": "Either vendor_id or vendor_number is required"}
        
        if not vendor:
            return {"error": "Vendor not found"}
        
        # Convert datetime to string for JSON serialization
        for key, value in vendor.items():
            if hasattr(value, 'isoformat'):
                vendor[key] = value.isoformat()
        
        return vendor
    
    def _list_vendors(self, args: Dict) -> Dict:
        """List vendors with filters"""
        where_clauses = ["is_active = TRUE"]
        params = []
        
        if args.get("status"):
            where_clauses.append("vendor_status = %s")
            params.append(args["status"])
        
        if args.get("vendor_group"):
            where_clauses.append("vendor_group = %s")
            params.append(args["vendor_group"])
        
        where_sql = " AND ".join(where_clauses)
        limit = args.get("limit", 50)
        
        vendors = query(
            f"SELECT * FROM vendors WHERE {where_sql} ORDER BY created_at DESC LIMIT %s",
            params + [limit]
        )
        
        # Convert datetime to string
        for vendor in vendors:
            for key, value in vendor.items():
                if hasattr(value, 'isoformat'):
                    vendor[key] = value.isoformat()
        
        return {"vendors": vendors, "count": len(vendors)}
    
    def _create_vendor(self, args: Dict) -> Dict:
        """Create a new vendor"""
        company_name = args.get("company_name")
        if not company_name:
            return {"error": "company_name is required"}
        
        # Generate vendor number
        last_vendor = query(
            "SELECT vendor_number FROM vendors ORDER BY CAST(vendor_number AS UNSIGNED) DESC LIMIT 1",
            fetchone=True
        )
        if last_vendor and last_vendor['vendor_number']:
            next_num = int(last_vendor['vendor_number']) + 1
        else:
            next_num = 1000001
        
        vendor_number = str(next_num)
        
        vendor_id = query("""
            INSERT INTO vendors (vendor_number, company_name, primary_contact_name, 
                                primary_contact_email, primary_contact_phone, vendor_group,
                                payment_terms, lead_time_days, vendor_status, approval_status)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
        """, (
            vendor_number,
            company_name,
            args.get("primary_contact_name"),
            args.get("primary_contact_email"),
            args.get("primary_contact_phone"),
            args.get("vendor_group", "Material"),
            args.get("payment_terms", "Net 30"),
            args.get("lead_time_days", 7),
            "Prospect",
            "Draft"
        ), commit=True)
        
        return {
            "vendor_id": vendor_id,
            "vendor_number": vendor_number,
            "message": "Vendor created successfully"
        }
    
    def _update_vendor(self, args: Dict) -> Dict:
        """Update vendor"""
        vendor_id = args.get("vendor_id")
        if not vendor_id:
            return {"error": "vendor_id is required"}
        
        # Check if vendor exists
        vendor = query("SELECT * FROM vendors WHERE id = %s", (vendor_id,), fetchone=True)
        if not vendor:
            return {"error": "Vendor not found"}
        
        # Build update query
        update_fields = []
        params = []
        
        for field in ["company_name", "primary_contact_email", "vendor_status", "quality_rating"]:
            if field in args:
                update_fields.append(f"{field} = %s")
                params.append(args[field])
        
        if update_fields:
            params.append(vendor_id)
            query(
                f"UPDATE vendors SET {', '.join(update_fields)} WHERE id = %s",
                params,
                commit=True
            )
        
        return {"message": "Vendor updated successfully"}
    
    def _assess_vendor_risk(self, args: Dict) -> Dict:
        """Assess vendor risk using AI model"""
        vendor_id = args.get("vendor_id")
        if not vendor_id:
            return {"error": "vendor_id is required"}
        
        vendor = query("SELECT * FROM vendors WHERE id = %s", (vendor_id,), fetchone=True)
        if not vendor:
            return {"error": "vendor not found"}
        
        # Import AI scorer
        from ai_vendor_scoring import VendorRiskScorer
        scorer = VendorRiskScorer()
        
        from datetime import datetime
        if isinstance(vendor.get('created_at'), str):
            vendor['created_at'] = datetime.strptime(vendor['created_at'], '%Y-%m-%d %H:%M:%S')
        
        risk_score = scorer.calculate_risk_score(vendor)
        risk_level = scorer.get_risk_level(risk_score)
        
        return {
            "vendor_id": vendor_id,
            "vendor_number": vendor["vendor_number"],
            "company_name": vendor["company_name"],
            "risk_score": risk_score,
            "risk_level": risk_level
        }
    
    def _get_vendor_contacts(self, args: Dict) -> Dict:
        """Get vendor contacts"""
        vendor_id = args.get("vendor_id")
        if not vendor_id:
            return {"error": "vendor_id is required"}
        
        contacts = query("SELECT * FROM vendor_contacts WHERE vendor_id = %s", (vendor_id,))
        
        for contact in contacts:
            for key, value in contact.items():
                if hasattr(value, 'isoformat'):
                    contact[key] = value.isoformat()
        
        return {"contacts": contacts, "count": len(contacts)}
    
    def _add_vendor_contact(self, args: Dict) -> Dict:
        """Add vendor contact"""
        vendor_id = args.get("vendor_id")
        contact_name = args.get("contact_name")
        
        if not vendor_id or not contact_name:
            return {"error": "vendor_id and contact_name are required"}
        
        contact_id = query(
            "INSERT INTO vendor_contacts (vendor_id, contact_name, email, phone) VALUES (%s,%s,%s,%s)",
            (vendor_id, contact_name, args.get("email"), args.get("phone")),
            commit=True
        )
        
        return {
            "contact_id": contact_id,
            "message": "Contact added successfully"
        }


# Global MCP server instance
mcp_server = MCPServer()
