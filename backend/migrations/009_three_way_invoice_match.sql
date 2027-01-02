-- Supplier invoice 3-way matching

CREATE TABLE IF NOT EXISTS supplier_invoices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    purchase_id INT NOT NULL,
    supplier_id INT NULL,
    invoice_number VARCHAR(100) NOT NULL,
    invoice_date DATE NULL,
    due_date DATE NULL,
    subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
    tax_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
    total_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
    match_status ENUM('pending','matched','exception','approved','rejected') NOT NULL DEFAULT 'pending',
    quantity_variance DECIMAL(12,2) NOT NULL DEFAULT 0,
    amount_variance DECIMAL(12,2) NOT NULL DEFAULT 0,
    exception_notes TEXT,
    created_by INT NULL,
    approved_by INT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_org_supplier_invoice (organization_id, invoice_number),
    INDEX idx_supplier_invoices_org_status (organization_id, match_status),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (purchase_id) REFERENCES purchases(id) ON DELETE CASCADE,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
