-- Tenant/Organization Foundation
-- Run after 001_initial_schema.sql:
-- mysql -u root -p supply_chain_db < migrations/002_tenant_foundation.sql

CREATE TABLE IF NOT EXISTS organizations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    status ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS organization_members (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    user_id INT NOT NULL,
    role ENUM('owner', 'admin', 'staff', 'supplier', 'customer') NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_organization_user (organization_id, user_id),
    INDEX idx_org_members_user (user_id),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET @sql = IF(EXISTS(
        SELECT 1 FROM information_schema.columns
        WHERE table_schema=DATABASE() AND table_name='users' AND column_name='organization_id'),
    'SELECT 1',
    'ALTER TABLE users ADD COLUMN organization_id INT NULL AFTER id');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(
        SELECT 1 FROM information_schema.statistics
        WHERE table_schema=DATABASE() AND table_name='users' AND index_name='idx_users_organization'),
    'SELECT 1',
    'ALTER TABLE users ADD INDEX idx_users_organization (organization_id)');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

INSERT INTO organizations (name, slug)
VALUES ('Default Organization', 'default')
ON DUPLICATE KEY UPDATE name=name;

SET @default_org_id = (SELECT id FROM organizations WHERE slug='default' LIMIT 1);

UPDATE users
SET organization_id=@default_org_id
WHERE organization_id IS NULL;

INSERT IGNORE INTO organization_members (organization_id, user_id, role)
SELECT organization_id, id,
       CASE role
           WHEN 'admin' THEN 'admin'
           WHEN 'staff' THEN 'staff'
           WHEN 'supplier' THEN 'supplier'
           ELSE 'customer'
       END
FROM users
WHERE organization_id IS NOT NULL;

-- Add organization_id to business tables only when those tables exist.
-- This migration is safe for databases created in stages.
SET @tenant_tables = 'inventory|purchases|sales|shipments|customers|payments|invoices|notifications|orders|vendors|suppliers';

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name='inventory'),
    IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='inventory' AND column_name='organization_id'),
       'SELECT 1',
       'ALTER TABLE inventory ADD COLUMN organization_id INT NULL, ADD INDEX idx_inventory_organization (organization_id)'),
    'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name='purchases'),
    IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='purchases' AND column_name='organization_id'), 'SELECT 1',
       'ALTER TABLE purchases ADD COLUMN organization_id INT NULL, ADD INDEX idx_purchases_organization (organization_id)'),
    'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name='sales'),
    IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='sales' AND column_name='organization_id'), 'SELECT 1',
       'ALTER TABLE sales ADD COLUMN organization_id INT NULL, ADD INDEX idx_sales_organization (organization_id)'),
    'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name='shipments'),
    IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='shipments' AND column_name='organization_id'), 'SELECT 1',
       'ALTER TABLE shipments ADD COLUMN organization_id INT NULL, ADD INDEX idx_shipments_organization (organization_id)'),
    'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name='customers'),
    IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='customers' AND column_name='organization_id'), 'SELECT 1',
       'ALTER TABLE customers ADD COLUMN organization_id INT NULL, ADD INDEX idx_customers_organization (organization_id)'),
    'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name='payments'),
    IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='payments' AND column_name='organization_id'), 'SELECT 1',
       'ALTER TABLE payments ADD COLUMN organization_id INT NULL, ADD INDEX idx_payments_organization (organization_id)'),
    'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name='invoices'),
    IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='invoices' AND column_name='organization_id'), 'SELECT 1',
       'ALTER TABLE invoices ADD COLUMN organization_id INT NULL, ADD INDEX idx_invoices_organization (organization_id)'),
    'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name='notifications'),
    IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='notifications' AND column_name='organization_id'), 'SELECT 1',
       'ALTER TABLE notifications ADD COLUMN organization_id INT NULL, ADD INDEX idx_notifications_organization (organization_id)'),
    'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name='orders'),
    IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='orders' AND column_name='organization_id'), 'SELECT 1',
       'ALTER TABLE orders ADD COLUMN organization_id INT NULL, ADD INDEX idx_orders_organization (organization_id)'),
    'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name='vendors'),
    IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='vendors' AND column_name='organization_id'), 'SELECT 1',
       'ALTER TABLE vendors ADD COLUMN organization_id INT NULL, ADD INDEX idx_vendors_organization (organization_id)'),
    'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name='suppliers'),
    IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='suppliers' AND column_name='organization_id'), 'SELECT 1',
       'ALTER TABLE suppliers ADD COLUMN organization_id INT NULL, ADD INDEX idx_suppliers_organization (organization_id)'),
    'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='inventory' AND column_name='organization_id'),
    'UPDATE inventory SET organization_id=@default_org_id WHERE organization_id IS NULL', 'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='purchases' AND column_name='organization_id'),
    'UPDATE purchases SET organization_id=@default_org_id WHERE organization_id IS NULL', 'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='sales' AND column_name='organization_id'),
    'UPDATE sales SET organization_id=@default_org_id WHERE organization_id IS NULL', 'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='shipments' AND column_name='organization_id'),
    'UPDATE shipments SET organization_id=@default_org_id WHERE organization_id IS NULL', 'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='customers' AND column_name='organization_id'),
    'UPDATE customers SET organization_id=@default_org_id WHERE organization_id IS NULL', 'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='payments' AND column_name='organization_id'),
    'UPDATE payments SET organization_id=@default_org_id WHERE organization_id IS NULL', 'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='invoices' AND column_name='organization_id'),
    'UPDATE invoices SET organization_id=@default_org_id WHERE organization_id IS NULL', 'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='notifications' AND column_name='organization_id'),
    'UPDATE notifications SET organization_id=@default_org_id WHERE organization_id IS NULL', 'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='orders' AND column_name='organization_id'),
    'UPDATE orders SET organization_id=@default_org_id WHERE organization_id IS NULL', 'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='vendors' AND column_name='organization_id'),
    'UPDATE vendors SET organization_id=@default_org_id WHERE organization_id IS NULL', 'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='suppliers' AND column_name='organization_id'),
    'UPDATE suppliers SET organization_id=@default_org_id WHERE organization_id IS NULL', 'SELECT 1');
PREPARE tenant_stmt FROM @sql; EXECUTE tenant_stmt; DEALLOCATE PREPARE tenant_stmt;
