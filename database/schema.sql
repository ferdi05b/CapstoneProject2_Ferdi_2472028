CREATE DATABASE IF NOT EXISTS sim_lab_db;
USE sim_lab_db;

-- Tabel Users
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    nama_lengkap VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    role ENUM('admin', 'kepala_lab', 'ketua_prodi', 'staf_admin', 'staf_lab') NOT NULL,
    is_active BOOLEAN DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS rooms (
    id INT PRIMARY KEY AUTO_INCREMENT,
    room_code VARCHAR(20) UNIQUE NOT NULL,
    room_name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inventory_categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    category_name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inventory_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    item_code VARCHAR(50) UNIQUE NOT NULL,
    item_name VARCHAR(150) NOT NULL,
    category_id INT NOT NULL,
    room_id INT NOT NULL,
    quantity INT DEFAULT 1,
    unit_price DECIMAL(12, 2),
    purchase_date DATE,
    item_condition ENUM('baik', 'rusak_ringan', 'rusak_berat') DEFAULT 'baik',
    status ENUM('aktif', 'maintenance', 'penghapusan') DEFAULT 'aktif',
    label_code VARCHAR(50),
    qr_code LONGTEXT,
    photo_url VARCHAR(255),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES inventory_categories(id),
    FOREIGN KEY (room_id) REFERENCES rooms(id),
    INDEX (item_code),
    INDEX (room_id)
);

CREATE TABLE IF NOT EXISTS bhp_categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    category_name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bhp_stock (
    id INT PRIMARY KEY AUTO_INCREMENT,
    bhp_code VARCHAR(50) UNIQUE NOT NULL,
    bhp_name VARCHAR(150) NOT NULL,
    category_id INT NOT NULL,
    room_id INT NOT NULL,
    current_stock INT DEFAULT 0,
    min_stock INT DEFAULT 10,
    unit VARCHAR(20),
    unit_price DECIMAL(12, 2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES bhp_categories(id),
    FOREIGN KEY (room_id) REFERENCES rooms(id),
    INDEX (bhp_code),
    INDEX (room_id)
);

CREATE TABLE IF NOT EXISTS procurements (
    id INT PRIMARY KEY AUTO_INCREMENT,
    procurement_code VARCHAR(50) UNIQUE NOT NULL,
    year INT NOT NULL,
    created_by INT NOT NULL,
    status ENUM('draft', 'locked', 'submitted', 'reviewed', 'approved', 'finalized', 'rejected') DEFAULT 'draft',
    review_date DATETIME,
    reviewed_by INT,
    finalization_date DATETIME,
    finalized_by INT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id),
    FOREIGN KEY (reviewed_by) REFERENCES users(id),
    FOREIGN KEY (finalized_by) REFERENCES users(id),
    INDEX (status),
    INDEX (year),
    INDEX (created_by)
);

CREATE TABLE IF NOT EXISTS procurement_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    procurement_id INT NOT NULL,
    item_type ENUM('inventory', 'bhp') NOT NULL,
    item_name VARCHAR(150) NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(12, 2) NOT NULL,
    total_price DECIMAL(14, 2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
    purchase_link VARCHAR(500),
    replacement_for INT,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (procurement_id) REFERENCES procurements(id) ON DELETE CASCADE,
    INDEX (procurement_id)
);

CREATE TABLE IF NOT EXISTS asset_received (
    id INT PRIMARY KEY AUTO_INCREMENT,
    procurement_item_id INT NOT NULL,
    inventory_item_id INT,
    received_quantity INT NOT NULL,
    received_date DATE NOT NULL,
    received_by INT NOT NULL,
    label_code VARCHAR(50),
    qr_code_generated BOOLEAN DEFAULT 0,
    photo_url VARCHAR(255),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (procurement_item_id) REFERENCES procurement_items(id),
    FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id),
    FOREIGN KEY (received_by) REFERENCES users(id),
    INDEX (received_date)
);

CREATE TABLE IF NOT EXISTS maintenance_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    inventory_item_id INT NOT NULL,
    maintenance_type ENUM('routine', 'repair', 'replacement') NOT NULL,
    maintenance_date DATE NOT NULL,
    maintenance_by INT NOT NULL,
    bhp_used INT,
    condition_before VARCHAR(50),
    condition_after VARCHAR(50),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id),
    FOREIGN KEY (maintenance_by) REFERENCES users(id),
    INDEX (maintenance_date),
    INDEX (inventory_item_id)
);

CREATE TABLE IF NOT EXISTS bhp_usage_log (
    id INT PRIMARY KEY AUTO_INCREMENT,
    bhp_stock_id INT NOT NULL,
    quantity_used INT NOT NULL,
    used_for VARCHAR(200),
    maintenance_log_id INT,
    used_by INT NOT NULL,
    usage_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (bhp_stock_id) REFERENCES bhp_stock(id),
    FOREIGN KEY (maintenance_log_id) REFERENCES maintenance_logs(id),
    FOREIGN KEY (used_by) REFERENCES users(id),
    INDEX (usage_date),
    INDEX (bhp_stock_id)
);

INSERT INTO users (username, password, nama_lengkap, email, role) VALUES
('admin', '$2a$10$0Cr9fMG.bE91CbRJ5U1NeO6HO7gR8TL4c8W7rJ.f9E6Zj8D3yVYti', 'Admin Sistem', 'admin@lab.local', 'admin'),
('kepala_lab', '$2a$10$0Cr9fMG.bE91CbRJ5U1NeO6HO7gR8TL4c8W7rJ.f9E6Zj8D3yVYti', 'Dr. Kepala Laboratorium', 'kepala@lab.local', 'kepala_lab'),
('ketua_prodi', '$2a$10$0Cr9fMG.bE91CbRJ5U1NeO6HO7gR8TL4c8W7rJ.f9E6Zj8D3yVYti', 'Prof. Ketua Program Studi', 'kaprodi@lab.local', 'ketua_prodi'),
('staf_admin', '$2a$10$0Cr9fMG.bE91CbRJ5U1NeO6HO7gR8TL4c8W7rJ.f9E6Zj8D3yVYti', 'Staf Administrasi', 'staf.admin@lab.local', 'staf_admin'),
('staf_lab', '$2a$10$0Cr9fMG.bE91CbRJ5U1NeO6HO7gR8TL4c8W7rJ.f9E6Zj8D3yVYti', 'Staf Laboratorium', 'staf.lab@lab.local', 'staf_lab');

INSERT INTO rooms (room_code, room_name, description) VALUES
('LAB-01', 'Lab Komputer', 'Laboratorium Komputer Dasar'),
('LAB-02', 'Lab Elektronika', 'Laboratorium Elektronika Terapan'),
('LAB-03', 'Lab Jaringan', 'Laboratorium Jaringan Komputer'),
('LAB-04', 'Lab Robotika', 'Laboratorium Robotika dan Otomasi');

INSERT INTO inventory_categories (category_name, description) VALUES
('Komputer & Laptop', 'Perangkat komputer dan laptop'),
('Server & Networking', 'Server dan perangkat jaringan'),
('Alat Ukur', 'Alat pengukur dan testing'),
('Peralatan Praktikum', 'Peralatan untuk praktikum');

INSERT INTO bhp_categories (category_name, description) VALUES
('Kertas & Tinta', 'Kertas dan tinta printer'),
('Kabel & Konektor', 'Kabel dan konektor elektronik'),
('Suku Cadang', 'Suku cadang elektronik'),
('Perlengkapan Kebersihan', 'Alat dan bahan pembersih');

-- password utk semua user password123, kalau gabisa ubah manual di database
