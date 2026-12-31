"""
Swagger/OpenAPI Configuration for Interactive API Documentation
"""
import os

SWAGGER_CONFIG = {
    "title": "SAP-Style Supply Chain Management API",
    "version": "1.0.0",
    "description": """
    Enterprise supply chain management system with AI-powered vendor analytics.
    
    ## Features
    - Vendor Management with SAP-style master data
    - AI-powered risk scoring and recommendations
    - AI Agent workflows for automation
    - MCP integration for AI model interaction
    - Enterprise-grade security
    
    ## Authentication
    Most endpoints require JWT authentication. Include your token in the Authorization header:
    ```
    Authorization: Bearer <your_jwt_token>
    ```
    
    ## Security
    - Rate limiting applied to all endpoints
    - API key authentication for sensitive operations
    - Audit logging for security events
    - IP filtering support
    """,
    "contact": {
        "name": "API Support",
        "email": "support@example.com"
    },
    "license": {
        "name": "Proprietary",
        "url": "https://example.com/license"
    },
    "servers": [
        {
            "url": os.getenv("API_PUBLIC_URL", "http://localhost:5000/api"),
            "description": "Development server"
        }
    ],
    "security": [
        {
            "BearerAuth": []
        }
    ],
    "securityDefinitions": {
        "BearerAuth": {
            "type": "apiKey",
            "name": "Authorization",
            "in": "header",
            "description": "JWT authentication token. Format: Bearer {token}"
        }
    },
    "tags": [
        {
            "name": "Authentication",
            "description": "User authentication and token management"
        },
        {
            "name": "Vendors",
            "description": "Vendor master data management"
        },
        {
            "name": "AI Analytics",
            "description": "AI-powered vendor analytics and insights"
        },
        {
            "name": "AI Agents",
            "description": "AI agent workflows for automation"
        },
        {
            "name": "MCP",
            "description": "Model Context Protocol for AI integration"
        },
        {
            "name": "Security",
            "description": "Security management and monitoring"
        }
    ]
}

# Path specifications for Swagger
SWAGGER_PATHS = {
    "/auth/login": {
        "post": {
            "summary": "User login",
            "tags": ["Authentication"],
            "requestBody": {
                "required": True,
                "content": {
                    "application/json": {
                        "schema": {
                            "type": "object",
                            "properties": {
                                "username": {"type": "string"},
                                "password": {"type": "string"}
                            },
                            "required": ["username", "password"]
                        }
                    }
                }
            },
            "responses": {
                "200": {
                    "description": "Login successful",
                    "content": {
                        "application/json": {
                            "schema": {
                                "type": "object",
                                "properties": {
                                    "token": {"type": "string"},
                                    "user": {"type": "object"}
                                }
                            }
                        }
                    }
                },
                "401": {
                    "description": "Invalid credentials"
                }
            }
        }
    },
    "/vendors": {
        "get": {
            "summary": "Get all vendors",
            "tags": ["Vendors"],
            "security": [{"BearerAuth": []}],
            "parameters": [
                {
                    "name": "status",
                    "in": "query",
                    "schema": {"type": "string", "enum": ["Active", "Blocked", "Prospect", "Inactive"]}
                },
                {
                    "name": "search",
                    "in": "query",
                    "schema": {"type": "string"}
                }
            ],
            "responses": {
                "200": {
                    "description": "List of vendors",
                    "content": {
                        "application/json": {
                            "schema": {
                                "type": "object",
                                "properties": {
                                    "items": {"type": "array"},
                                    "total": {"type": "integer"}
                                }
                            }
                        }
                    }
                }
            }
        },
        "post": {
            "summary": "Create new vendor",
            "tags": ["Vendors"],
            "security": [{"BearerAuth": []}],
            "requestBody": {
                "required": True,
                "content": {
                    "application/json": {
                        "schema": {
                            "type": "object",
                            "properties": {
                                "company_name": {"type": "string"},
                                "primary_contact_name": {"type": "string"},
                                "primary_contact_email": {"type": "string"},
                                "vendor_group": {"type": "string"},
                                "payment_terms": {"type": "string"}
                            },
                            "required": ["company_name"]
                        }
                    }
                }
            },
            "responses": {
                "201": {
                    "description": "Vendor created"
                }
            }
        }
    },
    "/vendors/{id}": {
        "get": {
            "summary": "Get vendor by ID",
            "tags": ["Vendors"],
            "security": [{"BearerAuth": []}],
            "parameters": [
                {
                    "name": "id",
                    "in": "path",
                    "required": True,
                    "schema": {"type": "integer"}
                }
            ],
            "responses": {
                "200": {
                    "description": "Vendor details"
                },
                "404": {
                    "description": "Vendor not found"
                }
            }
        },
        "put": {
            "summary": "Update vendor",
            "tags": ["Vendors"],
            "security": [{"BearerAuth": []}],
            "parameters": [
                {
                    "name": "id",
                    "in": "path",
                    "required": True,
                    "schema": {"type": "integer"}
                }
            ],
            "requestBody": {
                "required": True,
                "content": {
                    "application/json": {
                        "schema": {
                            "type": "object",
                            "properties": {
                                "company_name": {"type": "string"},
                                "vendor_status": {"type": "string"}
                            }
                        }
                    }
                }
            },
            "responses": {
                "200": {
                    "description": "Vendor updated"
                }
            }
        },
        "delete": {
            "summary": "Delete vendor",
            "tags": ["Vendors"],
            "security": [{"BearerAuth": []}],
            "parameters": [
                {
                    "name": "id",
                    "in": "path",
                    "required": True,
                    "schema": {"type": "integer"}
                }
            ],
            "responses": {
                "200": {
                    "description": "Vendor deleted"
                }
            }
        }
    },
    "/ai/vendor-risk-scores": {
        "get": {
            "summary": "Get AI risk scores for all vendors",
            "tags": ["AI Analytics"],
            "security": [{"BearerAuth": []}],
            "responses": {
                "200": {
                    "description": "Risk scores",
                    "content": {
                        "application/json": {
                            "schema": {
                                "type": "object",
                                "properties": {
                                    "items": {"type": "array"}
                                }
                            }
                        }
                    }
                }
            }
        }
    },
    "/ai/vendor-recommendations": {
        "post": {
            "summary": "Get AI vendor recommendations",
            "tags": ["AI Analytics"],
            "security": [{"BearerAuth": []}],
            "requestBody": {
                "required": True,
                "content": {
                    "application/json": {
                        "schema": {
                            "type": "object",
                            "properties": {
                                "vendor_group": {"type": "string"},
                                "max_lead_time": {"type": "integer"},
                                "min_quality": {"type": "number"}
                            }
                        }
                    }
                }
            },
            "responses": {
                "200": {
                    "description": "Recommendations"
                }
            }
        }
    },
    "/agents/onboarding": {
        "post": {
            "summary": "Execute vendor onboarding AI agent",
            "tags": ["AI Agents"],
            "security": [{"BearerAuth": []}],
            "requestBody": {
                "required": True,
                "content": {
                    "application/json": {
                        "schema": {
                            "type": "object",
                            "properties": {
                                "vendor_data": {"type": "object"}
                            }
                        }
                    }
                }
            },
            "responses": {
                "200": {
                    "description": "Agent execution result"
                }
            }
        }
    },
    "/agents/status": {
        "get": {
            "summary": "Get all AI agents status",
            "tags": ["AI Agents"],
            "security": [{"BearerAuth": []}],
            "responses": {
                "200": {
                    "description": "Agents status"
                }
            }
        }
    },
    "/mcp/info": {
        "get": {
            "summary": "Get MCP server information",
            "tags": ["MCP"],
            "security": [{"BearerAuth": []}],
            "responses": {
                "200": {
                    "description": "MCP server info"
                }
            }
        }
    },
    "/mcp/tools": {
        "get": {
            "summary": "List available MCP tools",
            "tags": ["MCP"],
            "security": [{"BearerAuth": []}],
            "responses": {
                "200": {
                    "description": "Available tools"
                }
            }
        }
    },
    "/security/api-keys": {
        "post": {
            "summary": "Generate API key",
            "tags": ["Security"],
            "security": [{"BearerAuth": []}],
            "requestBody": {
                "required": True,
                "content": {
                    "application/json": {
                        "schema": {
                            "type": "object",
                            "properties": {
                                "user_id": {"type": "integer"},
                                "permissions": {"type": "array", "items": {"type": "string"}}
                            }
                        }
                    }
                }
            },
            "responses": {
                "201": {
                    "description": "API key generated"
                }
            }
        }
    },
    "/security/security-status": {
        "get": {
            "summary": "Get security system status",
            "tags": ["Security"],
            "security": [{"BearerAuth": []}],
            "responses": {
                "200": {
                    "description": "Security status"
                }
            }
        }
    }
}
