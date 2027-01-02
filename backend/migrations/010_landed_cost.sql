-- Landed cost charges and allocation

CREATE TABLE IF NOT EXISTS purchase_landed_costs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    purchase_id INT NOT NULL,
    charge_type VARCHAR(40) NOT NULL,
    description VARCHAR(255),
    currency VARCHAR(10) NOT NULL DEFAULT 'NPR',
    amount DECIMAL(12,2) NOT NULL,
    allocation_method ENUM('quantity','value','equal') NOT NULL DEFAULT 'quantity',
    allocated_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
    status ENUM('draft','allocated','cancelled') NOT NULL DEFAULT 'draft',
    created_by INT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_landed_org_purchase (organization_id, purchase_id),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (purchase_id) REFERENCES purchases(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
