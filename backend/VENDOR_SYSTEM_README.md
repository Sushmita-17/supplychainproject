# SAP-Style Vendor Management System

## Overview
This is a professional, enterprise-grade vendor management system built with SAP-style master data principles. It includes comprehensive automation workflows, approval processes, performance tracking, and SAP integration capabilities.

## Features

### 1. SAP-Style Vendor Master Data
- **Auto-generated Vendor Numbers**: Sequential SAP-style IDs (1000001, 1000002, etc.)
- **Enterprise Fields**: Legal form, registration numbers, tax IDs, DUNS numbers
- **Multiple Addresses**: Separate billing and shipping addresses
- **Banking Details**: Full banking information for payments
- **Compliance Tracking**: ISO certifications, audit records, compliance status

### 2. Automation Workflows
- **Onboarding Workflow**: Automated multi-step vendor onboarding process
- **Approval Workflows**: Change requests for critical fields require approval
- **Performance Scoring**: Automated calculation of vendor performance scores
- **Quality Rating Updates**: Auto-update quality ratings based on performance metrics

### 3. Vendor Lifecycle Management
- **Status Tracking**: prospect → onboarding → active → inactive → blocked
- **Approval Status**: draft → pending → approved → rejected
- **Risk Assessment**: low, medium, high, critical risk levels
- **Soft Delete**: Vendors marked as deleted rather than removed

### 4. Performance Analytics
- **On-Time Delivery Rate**: Track delivery performance
- **Quality Acceptance Rate**: Monitor product quality
- **Response Time**: Measure vendor responsiveness
- **Order Accuracy**: Track order fulfillment accuracy
- **Overall Score**: Weighted calculation of all metrics

### 5. Document Management
- **Document Types**: W9, tax certificates, insurance, contracts, NDAs, certifications
- **Expiry Tracking**: Monitor document expiration dates
- **Status Tracking**: valid, expired, pending, rejected

### 6. SAP Integration
- **Sync Status**: Track integration status with SAP systems
- **SAP Vendor IDs**: Map internal vendors to SAP vendor IDs
- **Bulk Sync**: Sync all vendors with SAP
- **Individual Sync**: Sync specific vendors on-demand

## Database Schema

### Tables Created:
1. **vendors** - Main vendor master data
2. **vendor_contacts** - Multiple contacts per vendor
3. **vendor_banking** - Banking details for payments
4. **vendor_documents** - Document management
5. **vendor_compliance** - Compliance records
6. **vendor_approvals** - Approval workflow tracking
7. **vendor_performance_metrics** - Performance data
8. **vendor_workflow_history** - Audit trail

### Views Created:
1. **v_vendor_performance_summary** - Performance analytics
2. **v_vendor_compliance_status** - Compliance overview
3. **v_vendor_pending_approvals** - Pending approval queue

## API Endpoints

### Vendor Management
- `GET /api/vendors/` - List all vendors with filtering
- `GET /api/vendors/<id>` - Get single vendor with full details
- `POST /api/vendors/` - Create new vendor
- `PUT /api/vendors/<id>` - Update vendor
- `DELETE /api/vendors/<id>` - Soft delete vendor

### Contacts
- `POST /api/vendors/<id>/contacts` - Add contact
- `DELETE /api/vendors/<id>/contacts/<contact_id>` - Delete contact

### Banking
- `POST /api/vendors/<id>/banking` - Add banking details

### Documents
- `GET /api/vendors/<id>/documents` - List documents
- `POST /api/vendors/<id>/documents` - Upload document

### Performance
- `GET /api/vendors/performance-summary` - Get all vendor performance
- `GET /api/vendors/<id>/performance` - Get vendor performance
- `POST /api/vendors/<id>/performance` - Record performance metrics

### Approvals
- `GET /api/vendors/approvals/pending` - Get pending approvals
- `POST /api/vendors/<id>/approve` - Approve vendor
- `POST /api/vendors/<id>/reject` - Reject vendor

### Compliance
- `GET /api/vendors/<id>/compliance` - Get compliance records
- `POST /api/vendors/<id>/compliance` - Add compliance record
- `GET /api/vendors/compliance-status` - Get all compliance status

### History
- `GET /api/vendors/<id>/history` - Get workflow history

### SAP Integration
- `POST /api/vendors/sync-sap` - Sync all vendors with SAP
- `POST /api/vendors/<id>/sync-sap` - Sync specific vendor

## Installation

### 1. Run the Database Schema
```bash
mysql -u root -p supply_chain_db < backend/migrations/001_initial_schema.sql
```

### 2. Backend is Already Configured
The backend routes are already registered in `app.py` under `/api/vendors`

### 3. Frontend is Already Configured
The frontend component is at `frontend/src/pages/Vendors.js` and is accessible at `/vendors`

## Usage

### Creating a Vendor
1. Navigate to `/vendors` in the application
2. Click "Add Vendor"
3. Fill in the comprehensive vendor form:
   - Company Information (name, legal form, registration, tax ID)
   - Contact Information (primary contact, email, phone)
   - Address (billing/shipping addresses)
   - Business Details (vendor group, industry, revenue, employees)
   - Payment & Terms (payment terms, currency, credit limit)
   - Supply Chain (categories, risk level, ISO certification)
4. Click "Create Vendor"

### Vendor Onboarding Workflow
1. When creating a vendor, set `auto_onboard: true` to trigger automated onboarding
2. The vendor status will be set to "onboarding"
3. An approval workflow is automatically created
4. Approve the vendor from the "Approvals" panel
5. Vendor status changes to "active"

### Recording Performance
1. Open vendor details
2. Navigate to Performance tab
3. Enter metrics:
   - On-time delivery rate (%)
   - Quality acceptance rate (%)
   - Response time (hours)
   - Order accuracy rate (%)
   - Complaint count
   - Total orders
   - Total value
4. System automatically calculates overall performance score

### SAP Synchronization
1. Click "Sync SAP" button to sync all vendors
2. Or sync individual vendors from detail view
3. Integration status updates to "synced"
4. SAP vendor ID is assigned

## Frontend Features

### Dashboard
- Real-time statistics (total, active, onboarding, pending approvals)
- Quick access to pending approvals panel

### Filtering & Search
- Filter by status (prospect, onboarding, active, inactive, blocked)
- Search by vendor number, company name, or email
- Real-time filtering

### Vendor Table
- SAP-style vendor numbers
- Company information with location
- Contact details
- Vendor group classification
- Status badges with color coding
- Risk level indicators
- Quality ratings with stars
- SAP integration status
- Quick actions (edit, delete)

### Vendor Detail Modal
- Comprehensive vendor overview
- Status and risk indicators
- Quality rating display
- SAP integration status
- Detailed information grid
- Workflow history with audit trail
- Quick action buttons

### Approval Panel
- List of pending approvals
- Workflow type indicators
- Days pending counter
- Quick approve/reject actions

## Security & Access Control

- **Role-Based Access**: Only admin and staff can access vendor management
- **Token Authentication**: All API endpoints require valid JWT token
- **Change Approval**: Critical field changes require approval workflow
- **Audit Trail**: All actions logged in workflow history

## Performance Metrics Calculation

The overall performance score is calculated using weighted metrics:
- On-Time Delivery Rate: 35%
- Quality Acceptance Rate: 35%
- Order Accuracy Rate: 20%
- Response Time Score: 10%

Response time score is calculated as: `max(0, 100 - (response_time_hours / 24 * 10))`

## Future Enhancements

- [ ] Integration with actual SAP S/4HANA system
- [ ] Automated document expiry alerts
- [ ] Vendor risk scoring algorithm
- [ ] Multi-currency support enhancements
- [ ] Advanced reporting and dashboards
- [ ] Vendor portal for self-service updates
- [ ] Integration with procurement systems
- [ ] AI-powered vendor recommendations
