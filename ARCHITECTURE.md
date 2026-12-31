# System Architecture

## Overview

This SAP-style Supply Chain Management System follows a modern microservices-inspired architecture with clear separation between frontend, backend, and AI components.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend (React)                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  │
│  │ Dashboard│  │ Vendors  │  │ VendorAI │  │ Reports  │  │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘  │
│                     ┌──────────────┐                       │
│                     │ Auth Context  │                       │
│                     └──────────────┘                       │
└──────────────────────────────┬──────────────────────────────┘
                               │ HTTP/REST API
                               │ JWT Authentication
┌──────────────────────────────┴──────────────────────────────┐
│                      Backend (Flask)                        │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              API Routes Layer                         │  │
│  │  auth | vendors | ai | inventory | sales | ...       │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Business Logic Layer                     │  │
│  │  Validation | Security | Authentication Middleware   │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              AI/ML Layer                              │  │
│  │  Risk Scoring | Recommendations | Analytics          │  │
│  └──────────────────────────────────────────────────────┘  │
└──────────────────────────────┬──────────────────────────────┘
                               │ MySQL Connector
┌──────────────────────────────┴──────────────────────────────┐
│                    Database (MySQL 8.0)                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  │
│  │ Vendors  │  │ Users    │  │ Contacts │  │ Approvals│  │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘  │
└──────────────────────────────────────────────────────────────┘
```

## Component Details

### Frontend Layer

**Technology Stack:**
- React 18 with functional components and Hooks
- React Router for client-side routing
- Context API for global state (authentication)
- Inline styles for component styling (SAP-style design)

**Key Components:**
- `App.js` - Main routing and role-based access control
- `Navbar.js` - Navigation with role-based menu
- `Vendors.js` - Vendor management with CRUD operations
- `VendorAI.js` - AI analytics dashboard
- `Dashboard.js` - Overview with KPIs

**State Management:**
- Local component state for UI interactions
- Context API for authentication state
- API calls for data fetching

### Backend Layer

**Technology Stack:**
- Flask (Python web framework)
- Flask-CORS for cross-origin requests
- MySQL Connector for database operations
- PyJWT for token-based authentication
- Custom AI models for vendor analytics

**API Structure:**
```
/api/
├── auth/          # Authentication endpoints
├── vendors/       # Vendor CRUD operations
├── ai/            # AI-powered analytics
├── inventory/     # Inventory management
├── sales/         # Sales orders
├── purchases/     # Purchase orders
├── suppliers/     # Supplier management
├── customers/     # Customer management
├── shipments/     # Logistics tracking
├── payments/      # Payment processing
├── invoices/      # Invoice management
├── finance/       # Financial reporting
├── forecast/      # Demand forecasting
├── reports/       # Business intelligence
├── chat/          # Internal messaging
├── notifications/ # Real-time alerts
├── settings/      # User settings
└── users/         # User management
```

**Security Layer:**
- JWT token authentication
- Role-based access control (RBAC)
- Input validation middleware
- XSS prevention
- SQL injection prevention (parameterized queries)

### AI/ML Layer

**Components:**
1. **VendorRiskScorer** - Multi-factor risk assessment
   - Quality rating analysis
   - Lead time evaluation
   - Status and approval tracking
   - Integration monitoring
   - Vendor age factor

2. **VendorRecommender** - Smart vendor matching
   - Criteria-based filtering
   - Match score calculation
   - Risk-adjusted rankings

3. **VendorAnalytics** - Business intelligence
   - Portfolio analysis
   - Trend identification
   - KPI summaries

### Database Layer

**Schema Design:**
- Normalized tables for data integrity
- Foreign key constraints for referential integrity
- Indexed columns for query performance
- ENUM types for controlled vocabularies

**Key Tables:**
- `vendors` - Master vendor data
- `vendor_contacts` - Contact information
- `vendor_approvals` - Workflow management
- `users` - User accounts and roles

## Data Flow

### Authentication Flow
```
User → Login → API → Validate Credentials → Generate JWT → Return Token
User → API Request → Include JWT → Validate Token → Process Request
```

### Vendor Creation Flow
```
User → Create Vendor Form → API → Validate Input → Generate Vendor Number
→ Insert to Database → Return Vendor ID → Update UI
```

### AI Risk Scoring Flow
```
Request → Fetch Vendor Data → Apply Risk Model → Calculate Score
→ Determine Risk Level → Return Results → Display in UI
```

## Security Architecture

### Authentication
- JWT tokens with expiration
- Token refresh mechanism
- Secure token storage (localStorage)

### Authorization
- Role-based access control (Admin, Staff)
- Route-level protection
- API endpoint protection

### Data Protection
- Input validation and sanitization
- Parameterized SQL queries
- CORS configuration
- Environment variable management

## Performance Considerations

### Database Optimization
- Indexed columns for frequent queries
- Foreign key constraints for data integrity
- Connection pooling (future enhancement)

### API Optimization
- Efficient query design
- Pagination for large datasets
- Caching strategy (future - Redis)

### Frontend Optimization
- Lazy loading of components
- Efficient state management
- Minimal re-renders

## Deployment Architecture

### Development Environment
```
Frontend: localhost:3000 (React dev server)
Backend: localhost:5000 (Flask dev server)
Database: localhost:3306 (MySQL)
```

### Production Environment (Docker)
```
Frontend: Node container on port 3000
Backend: Python container on port 5000
Database: MySQL container on port 3306
Network: Bridge network for inter-container communication
```

## Scalability Considerations

### Horizontal Scaling
- Stateless API design
- Containerized deployment
- Load balancer ready

### Vertical Scaling
- Database indexing
- Query optimization
- Caching layer

### Future Enhancements
- Redis caching for frequently accessed data
- Message queue for async processing
- Microservices decomposition
- CDN for static assets
