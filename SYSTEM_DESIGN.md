# System Design Architecture

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           Presentation Layer                             │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                    React Frontend (SPA)                            │  │
│  │  Dashboard | Vendors | VendorAI | Inventory | Sales | Reports    │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ REST API (HTTP/HTTPS)
                                     │ JWT Authentication
┌────────────────────────────────────┴────────────────────────────────────┐
│                            API Gateway Layer                             │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                    Flask Application                              │  │
│  │  Auth Middleware | Validation Middleware | CORS                 │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
┌────────────────────────────────────┴────────────────────────────────────┐
│                           Service Layer                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────┐  │
│  │   Vendors    │  │   AI/ML      │  │   Agents     │  │  Other   │  │
│  │   Service    │  │   Service    │  │   Service    │  │ Services │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────┘  │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
┌────────────────────────────────────┴────────────────────────────────────┐
│                         AI Agent Layer                                    │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                    Agent Orchestrator                              │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │  │
│  │  │ Onboarding   │  │   Risk       │  │ Procurement  │          │  │
│  │  │   Agent      │  │ Assessment   │  │   Agent      │          │  │
│  │  └──────────────┘  └──────────────┘  └──────────────┘          │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
┌────────────────────────────────────┴────────────────────────────────────┐
│                          Data Access Layer                               │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                    Database Connector                               │  │
│  │                    Connection Pool                                  │  │
│  │                    Query Builder                                     │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
┌────────────────────────────────────┴────────────────────────────────────┐
│                           Data Layer                                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────┐  │
│  │   Vendors    │  │   Users      │  │   Contacts   │  │  Other   │  │
│  │   Table      │  │   Table      │  │   Table      │  │  Tables  │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────┘  │
│                              MySQL 8.0                                 │
└─────────────────────────────────────────────────────────────────────────┘
```

## AI Agent Architecture

### Agent Framework Design

```
┌─────────────────────────────────────────────────────────────────┐
│                     Agent Orchestrator                           │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Agent Registry                                           │  │
│  │  - Vendor Onboarding Agent                                │  │
│  │  - Risk Assessment Agent                                   │  │
│  │  - Procurement Agent                                       │  │
│  └───────────────────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Workflow Registry                                         │  │
│  │  - Onboarding Workflow                                    │  │
│  │  - Risk Monitoring Workflow                                │  │
│  │  - Procurement Workflow                                   │  │
│  └───────────────────────────────────────────────────────────┘  │
└────────────────────────────────────┬────────────────────────────┘
                                     │
┌────────────────────────────────────┴────────────────────────────┐
│                      Individual Agents                           │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              Vendor Onboarding Agent                        │  │
│  │  Tools:                                                   │  │
│  │  - validate_vendor_data()                                  │  │
│  │  - assess_initial_risk()                                    │  │
│  │  - check_compliance()                                      │  │
│  │  - recommend_approval_path()                               │  │
│  │  Memory: Event log of onboarding decisions                 │  │
│  └───────────────────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              Risk Assessment Agent                          │  │
│  │  Tools:                                                   │  │
│  │  - calculate_comprehensive_risk()                           │  │
│  │  - detect_risk_anomalies()                                 │  │
│  │  - generate_risk_report()                                  │  │
│  │  - recommend_mitigation_actions()                          │  │
│  │  Memory: Risk assessment history                           │  │
│  └───────────────────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              Procurement Agent                             │  │
│  │  Tools:                                                   │  │
│  │  - analyze_vendor_performance()                            │  │
│  │  - recommend_vendors()                                     │  │
│  │  - optimize_purchase_order()                              │  │
│  │  - forecast_demand()                                       │  │
│  │  Memory: Procurement decisions history                     │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Agent Workflow Orchestration

### Vendor Onboarding Workflow

```
User Input (Vendor Data)
         ↓
┌──────────────────────────┐
│  Onboarding Agent        │
│  1. Validate Data        │ → Validation Result
│  2. Assess Risk          │ → Risk Score
│  3. Check Compliance     │ → Compliance Status
│  4. Recommend Path       │ → Approval Workflow
└──────────────────────────┘
         ↓
    Decision Point
         ↓
    ┌────┴────┐
    ↓         ↓
Auto-approve  Manual Review
    ↓         ↓
Create Vendor  Request Additional Info
```

### Risk Assessment Workflow

```
Trigger (Scheduled/Manual)
         ↓
┌──────────────────────────┐
│  Risk Assessment Agent   │
│  1. Calculate Risk       │ → Risk Score (0-100)
│  2. Detect Anomalies     │ → Anomaly List
│  3. Generate Report      │ → Risk Report
│  4. Recommend Actions    │ → Mitigation Steps
└──────────────────────────┘
         ↓
    Risk Level
    (Low/Med/High/Critical)
         ↓
    Alert Generation
         ↓
    Notification System
```

### Procurement Workflow

```
Procurement Request
         ↓
┌──────────────────────────┐
│  Procurement Agent       │
│  1. Analyze Requirements│ → Vendor Candidates
│  2. Recommend Vendors   │ → Ranked List
│  3. Analyze Performance │ → Performance Scores
│  4. Optimize Order      │ → Optimal Parameters
└──────────────────────────┘
         ↓
    Vendor Selection
         ↓
    Purchase Order Creation
```

## Data Flow Diagrams

### Authentication Flow

```
Client → POST /api/auth/login
         ↓
    Flask App
         ↓
    Validate Credentials
         ↓
    Generate JWT Token
         ↓
    Return Token + User Info
         ↓
Client stores token
         ↓
Subsequent requests include JWT in Authorization header
         ↓
    Token Validation Middleware
         ↓
    Route Handler
```

### AI Agent Execution Flow

```
Client → POST /api/agents/onboarding
         ↓
    Flask App (with JWT validation)
         ↓
    Agent Orchestrator
         ↓
    Vendor Onboarding Agent
         ↓
    Execute Tools (validate, assess, check, recommend)
         ↓
    Update Agent Memory
         ↓
    Return Results
         ↓
Client displays results
```

### Vendor Creation with AI Flow

```
User fills vendor form
         ↓
Client → POST /api/vendors
         ↓
Backend validates input
         ↓
Generate vendor number
         ↓
Insert to database
         ↓
(Optional) Trigger Onboarding Agent
         ↓
Agent assesses risk & compliance
         ↓
Agent recommends approval path
         ↓
Return vendor ID + AI assessment
```

## Security Architecture

### Authentication Layer
- JWT token-based authentication
- Token expiration: 24 hours
- Token refresh mechanism (future enhancement)
- Secure token storage (localStorage)

### Authorization Layer
- Role-based access control (RBAC)
- Roles: Admin, Staff, Supplier, Customer
- Route-level protection
- API endpoint protection
- Resource-level permissions (future)

### Data Security
- Input validation and sanitization
- SQL injection prevention (parameterized queries)
- XSS prevention (output encoding)
- CORS configuration
- Environment variable management

### API Security
- Rate limiting (future - Redis)
- Request size limits
- HTTPS enforcement (production)
- API key management (future)

## Scalability Architecture

### Horizontal Scaling
- Stateless API design
- Containerized deployment (Docker)
- Load balancer ready
- Session-less authentication (JWT)

### Vertical Scaling
- Database indexing
- Query optimization
- Connection pooling
- Caching strategy (future - Redis)

### Microservices Readiness
- Modular API structure
- Separate service boundaries
- Independent deployment
- Service discovery (future)

## Performance Optimization

### Database Optimization
- Indexed columns on frequently queried fields
- Foreign key constraints for referential integrity
- Query optimization with proper JOINs
- Connection pooling

### API Optimization
- Efficient query design
- Pagination for large datasets
- Response compression (future)
- Caching strategy (future - Redis)

### Frontend Optimization
- Lazy loading of components
- Efficient state management
- Code splitting (future)
- Image optimization (future)

## Monitoring & Observability

### Logging
- Structured logging with file rotation
- Separate error logs
- Request logging (future)
- Agent execution logging

### Metrics (Future)
- API response times
- Database query times
- Agent execution metrics
- Error rates

### Health Checks
- `/api/health` endpoint
- Database connectivity check
- Agent status check

## Deployment Architecture

### Development
```
Frontend: localhost:3000 (React dev server)
Backend: localhost:5000 (Flask dev server)
Database: localhost:3306 (MySQL)
```

### Production (Docker)
```
┌─────────────────────────────────┐
│         Load Balancer           │
│         (Nginx/HAProxy)         │
└──────────────┬──────────────────┘
               │
       ┌───────┴───────┐
       ↓               ↓
┌──────────────┐  ┌──────────────┐
│  Frontend    │  │  Backend     │
│  Container   │  │  Container   │
│  (Node.js)   │  │  (Python)    │
└──────────────┘  └──────┬───────┘
                         │
                ┌────────┴────────┐
                ↓                 ↓
         ┌──────────────┐  ┌──────────────┐
         │   MySQL      │  │   Redis      │
         │  Container   │  │  Container   │
         └──────────────┘  └──────────────┘
```

## Technology Rationale

### Frontend: React
- Component-based architecture
- Large ecosystem and community
- Virtual DOM for performance
- Hooks for state management
- Easy integration with APIs

### Backend: Flask
- Lightweight and flexible
- Easy to learn and use
- Good for REST APIs
- Extensible with blueprints
- Python ecosystem for AI/ML

### Database: MySQL
- Relational data model
- ACID compliance
- Strong consistency
- Widely used in enterprise
- Good for transactional operations

### AI Framework: Custom Agent Framework
- LangChain-inspired architecture
- Flexible and extensible
- No external dependencies
- Easy to understand
- Production-ready

## Future Enhancements

### MCP Integration (Optional)
- Model Context Protocol for LLM integration
- Enhanced agent capabilities with external models
- Tool calling with external APIs
- Context-aware agent interactions

### Advanced AI Features
- LangChain integration for complex workflows
- Vector database for semantic search
- LLM integration for natural language queries
- Reinforcement learning for decision optimization

### Infrastructure
- Kubernetes orchestration
- CI/CD pipeline (GitHub Actions)
- Monitoring (Prometheus/Grafana)
- Log aggregation (ELK Stack)

### Features
- Real-time notifications (WebSockets)
- Advanced reporting with charts
- Mobile application (React Native)
- Multi-language support
