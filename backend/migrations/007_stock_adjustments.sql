-- Audited inventory stock adjustments

CREATE TABLE IF NOT EXISTS stock_adjustments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    adjustment_number VARCHAR(30) NOT NULL,
    inventory_id INT NOT NULL,
    branch_id INT NULL,
    adjustment_type VARCHAR(30) NOT NULL,
    quantity_change DECIMAL(12,2) NOT NULL,
    previous_quantity DECIMAL(12,2) NOT NULL,
    resulting_quantity DECIMAL(12,2) NOT NULL,
    reason TEXT NOT NULL,
    reference VARCHAR(100),
    adjusted_by INT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_org_adjustment_number (organization_id, adjustment_number),
    INDEX idx_adjustments_org_inventory (organization_id, inventory_id),
    INDEX idx_adjustments_org_branch (organization_id, branch_id),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (inventory_id) REFERENCES inventory(id) ON DELETE CASCADE,
    FOREIGN KEY (branch_id) REFERENCES organization_branches(id) ON DELETE SET NULL,
    FOREIGN KEY (adjusted_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
