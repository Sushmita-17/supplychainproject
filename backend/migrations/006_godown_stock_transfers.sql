-- Branch/Godown stock balances and transfers

CREATE TABLE IF NOT EXISTS inventory_branch_stock (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    inventory_id INT NOT NULL,
    branch_id INT NOT NULL,
    stock_quantity DECIMAL(12,2) NOT NULL DEFAULT 0,
    reorder_point DECIMAL(12,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_org_inventory_branch (organization_id, inventory_id, branch_id),
    INDEX idx_branch_stock_org_branch (organization_id, branch_id),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (inventory_id) REFERENCES inventory(id) ON DELETE CASCADE,
    FOREIGN KEY (branch_id) REFERENCES organization_branches(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS stock_transfers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    transfer_number VARCHAR(30) NOT NULL,
    inventory_id INT NOT NULL,
    from_branch_id INT NOT NULL,
    to_branch_id INT NOT NULL,
    quantity DECIMAL(12,2) NOT NULL,
    status ENUM('draft','in_transit','completed','cancelled') NOT NULL DEFAULT 'draft',
    notes TEXT,
    requested_by INT NULL,
    completed_by INT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,
    UNIQUE KEY uq_org_transfer_number (organization_id, transfer_number),
    INDEX idx_transfers_org_status (organization_id, status),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (inventory_id) REFERENCES inventory(id) ON DELETE CASCADE,
    FOREIGN KEY (from_branch_id) REFERENCES organization_branches(id),
    FOREIGN KEY (to_branch_id) REFERENCES organization_branches(id),
    FOREIGN KEY (requested_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (completed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO inventory_branch_stock
    (organization_id, inventory_id, branch_id, stock_quantity, reorder_point)
SELECT i.organization_id, i.id, b.id, i.stock_quantity,
       COALESCE(i.reorder_point, 0)
FROM inventory i
JOIN organization_branches b
  ON b.organization_id=i.organization_id
 AND b.is_primary=TRUE
WHERE i.organization_id IS NOT NULL;
