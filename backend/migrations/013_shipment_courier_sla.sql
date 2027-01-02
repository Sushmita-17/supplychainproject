-- Courier assignments and shipment SLA

CREATE TABLE IF NOT EXISTS shipment_couriers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(30) NOT NULL,
    phone VARCHAR(30),
    service_level VARCHAR(50),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_org_courier_code (organization_id, code),
    INDEX idx_couriers_org (organization_id),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='shipments' AND column_name='courier_id'),
    'SELECT 1', 'ALTER TABLE shipments ADD COLUMN courier_id INT NULL');
PREPARE shipment_stmt FROM @sql; EXECUTE shipment_stmt; DEALLOCATE PREPARE shipment_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='shipments' AND column_name='sla_due_at'),
    'SELECT 1', 'ALTER TABLE shipments ADD COLUMN sla_due_at TIMESTAMP NULL');
PREPARE shipment_stmt FROM @sql; EXECUTE shipment_stmt; DEALLOCATE PREPARE shipment_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='shipments' AND column_name='delay_reason'),
    'SELECT 1', 'ALTER TABLE shipments ADD COLUMN delay_reason VARCHAR(255) NULL');
PREPARE shipment_stmt FROM @sql; EXECUTE shipment_stmt; DEALLOCATE PREPARE shipment_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='shipments' AND column_name='sla_status'),
    'SELECT 1', 'ALTER TABLE shipments ADD COLUMN sla_status VARCHAR(20) NOT NULL DEFAULT \'on_time\'');
PREPARE shipment_stmt FROM @sql; EXECUTE shipment_stmt; DEALLOCATE PREPARE shipment_stmt;
