-- Migration 001: Initial Schema
-- This file contains the initial database schema for the supply chain management system

-- Run this migration: mysql -u root -p supply_chain_db < migrations/001_initial_schema.sql

-- Vendors Table
CREATE TABLE IF NOT EXISTS vendors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vendor_number VARCHAR(20) UNIQUE NOT NULL,
    company_name VARCHAR(200) NOT NULL,
    legal_form VARCHAR(50),
    tax_id VARCHAR(50),
    primary_contact_name VARCHAR(150),
    primary_contact_email VARCHAR(150),
    primary_contact_phone VARCHAR(30),
    city VARCHAR(100),
    country VARCHAR(100) DEFAULT 'US',
    vendor_group VARCHAR(50) DEFAULT 'Material',
    payment_terms VARCHAR(50) DEFAULT 'Net 30',
    currency VARCHAR(10) DEFAULT 'USD',
    lead_time_days INT DEFAULT 7,
    quality_rating DECIMAL(3,2) DEFAULT 0.00,
    vendor_status ENUM('Active', 'Blocked', 'Prospect', 'Inactive') DEFAULT 'Prospect',
    approval_status ENUM('Draft', 'Pending', 'Approved', 'Rejected') DEFAULT 'Draft',
    risk_level ENUM('Low', 'Medium', 'High', 'Critical') DEFAULT 'Medium',
    sap_vendor_id VARCHAR(20),
    integration_status ENUM('not_integrated', 'synced', 'error') DEFAULT 'not_integrated',
    last_synced_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    INDEX idx_vendor_number (vendor_number),
    INDEX idx_vendor_status (vendor_status),
    INDEX idx_vendor_group (vendor_group)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Vendor Contacts Table
CREATE TABLE IF NOT EXISTS vendor_contacts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vendor_id INT NOT NULL,
    contact_name VARCHAR(150) NOT NULL,
    email VARCHAR(150),
    phone VARCHAR(30),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Vendor Approvals Table
CREATE TABLE IF NOT EXISTS vendor_approvals (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vendor_id INT NOT NULL,
    workflow_type VARCHAR(50),
    status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    role ENUM('admin', 'staff', 'supplier', 'customer') DEFAULT 'staff',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_email (email),
    INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
