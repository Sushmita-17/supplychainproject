-- Organization and Branch/Godown onboarding foundation

CREATE TABLE IF NOT EXISTS organization_branches (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(30) NOT NULL,
    branch_type VARCHAR(30) NOT NULL DEFAULT 'godown',
    address VARCHAR(255),
    city VARCHAR(100),
    province VARCHAR(100),
    phone VARCHAR(30),
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_org_branch_code (organization_id, code),
    INDEX idx_org_branches_org (organization_id),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='organizations' AND column_name='pan_number'),
    'SELECT 1', 'ALTER TABLE organizations ADD COLUMN pan_number VARCHAR(20) NULL');
PREPARE organization_stmt FROM @sql; EXECUTE organization_stmt; DEALLOCATE PREPARE organization_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='organizations' AND column_name='vat_number'),
    'SELECT 1', 'ALTER TABLE organizations ADD COLUMN vat_number VARCHAR(20) NULL');
PREPARE organization_stmt FROM @sql; EXECUTE organization_stmt; DEALLOCATE PREPARE organization_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='organizations' AND column_name='address'),
    'SELECT 1', 'ALTER TABLE organizations ADD COLUMN address VARCHAR(255) NULL');
PREPARE organization_stmt FROM @sql; EXECUTE organization_stmt; DEALLOCATE PREPARE organization_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='organizations' AND column_name='city'),
    'SELECT 1', 'ALTER TABLE organizations ADD COLUMN city VARCHAR(100) NULL');
PREPARE organization_stmt FROM @sql; EXECUTE organization_stmt; DEALLOCATE PREPARE organization_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='organizations' AND column_name='province'),
    'SELECT 1', 'ALTER TABLE organizations ADD COLUMN province VARCHAR(100) NULL');
PREPARE organization_stmt FROM @sql; EXECUTE organization_stmt; DEALLOCATE PREPARE organization_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='organizations' AND column_name='phone'),
    'SELECT 1', 'ALTER TABLE organizations ADD COLUMN phone VARCHAR(30) NULL');
PREPARE organization_stmt FROM @sql; EXECUTE organization_stmt; DEALLOCATE PREPARE organization_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='organizations' AND column_name='email'),
    'SELECT 1', 'ALTER TABLE organizations ADD COLUMN email VARCHAR(150) NULL');
PREPARE organization_stmt FROM @sql; EXECUTE organization_stmt; DEALLOCATE PREPARE organization_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='organizations' AND column_name='fiscal_year_start'),
    'SELECT 1', 'ALTER TABLE organizations ADD COLUMN fiscal_year_start VARCHAR(20) NOT NULL DEFAULT \'Baishakh\'');
PREPARE organization_stmt FROM @sql; EXECUTE organization_stmt; DEALLOCATE PREPARE organization_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='organizations' AND column_name='subscription_plan'),
    'SELECT 1', 'ALTER TABLE organizations ADD COLUMN subscription_plan VARCHAR(30) NOT NULL DEFAULT \'trial\'');
PREPARE organization_stmt FROM @sql; EXECUTE organization_stmt; DEALLOCATE PREPARE organization_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='organizations' AND column_name='onboarding_completed'),
    'SELECT 1', 'ALTER TABLE organizations ADD COLUMN onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE');
PREPARE organization_stmt FROM @sql; EXECUTE organization_stmt; DEALLOCATE PREPARE organization_stmt;

INSERT IGNORE INTO organization_branches
    (organization_id, name, code, branch_type, is_primary, is_active)
SELECT id, 'Main Branch', 'MAIN', 'head_office', TRUE, TRUE
FROM organizations;
