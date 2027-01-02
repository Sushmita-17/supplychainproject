-- Customer credit limits and overdue ageing support

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='customers' AND column_name='credit_limit'),
    'SELECT 1', 'ALTER TABLE customers ADD COLUMN credit_limit DECIMAL(12,2) NOT NULL DEFAULT 0');
PREPARE credit_stmt FROM @sql; EXECUTE credit_stmt; DEALLOCATE PREPARE credit_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='customers' AND column_name='credit_days'),
    'SELECT 1', 'ALTER TABLE customers ADD COLUMN credit_days INT NOT NULL DEFAULT 0');
PREPARE credit_stmt FROM @sql; EXECUTE credit_stmt; DEALLOCATE PREPARE credit_stmt;

SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='customers' AND column_name='credit_blocked'),
    'SELECT 1', 'ALTER TABLE customers ADD COLUMN credit_blocked BOOLEAN NOT NULL DEFAULT FALSE');
PREPARE credit_stmt FROM @sql; EXECUTE credit_stmt; DEALLOCATE PREPARE credit_stmt;
