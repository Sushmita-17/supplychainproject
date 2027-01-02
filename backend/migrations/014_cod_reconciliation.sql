-- Courier COD collections and settlements

CREATE TABLE IF NOT EXISTS cod_settlements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    courier_id INT NOT NULL,
    settlement_number VARCHAR(30) NOT NULL,
    settlement_date DATE NOT NULL,
    collected_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
    courier_deductions DECIMAL(12,2) NOT NULL DEFAULT 0,
    net_payable DECIMAL(12,2) NOT NULL DEFAULT 0,
    status ENUM('draft','submitted','reconciled','paid','disputed','cancelled') NOT NULL DEFAULT 'draft',
    notes TEXT,
    created_by INT NULL,
    reconciled_by INT NULL,
    reconciled_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_org_cod_settlement_number (organization_id, settlement_number),
    INDEX idx_cod_org_status (organization_id, status),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (courier_id) REFERENCES shipment_couriers(id),
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (reconciled_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS cod_settlement_shipments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    settlement_id INT NOT NULL,
    shipment_id INT NOT NULL,
    cod_amount DECIMAL(12,2) NOT NULL,
    collected_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
    status ENUM('pending','collected','short','missing','reconciled') NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_settlement_shipment (settlement_id, shipment_id),
    INDEX idx_cod_ship_org (organization_id, shipment_id),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (settlement_id) REFERENCES cod_settlements(id) ON DELETE CASCADE,
    FOREIGN KEY (shipment_id) REFERENCES shipments(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
