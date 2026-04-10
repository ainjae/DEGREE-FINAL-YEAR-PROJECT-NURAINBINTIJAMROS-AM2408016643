-- ============================================================
-- UPTM SBSMS Database Schema
-- Import this file in phpMyAdmin: Database > Import
-- ============================================================

CREATE DATABASE IF NOT EXISTS uptm_sbsms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE uptm_sbsms;

-- ── Users ────────────────────────────────────────────────────
CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100)        NOT NULL,
  email         VARCHAR(150)        NOT NULL UNIQUE,
  password_hash VARCHAR(255)        NOT NULL,
  role          ENUM('admin','student') NOT NULL DEFAULT 'student',
  matric_number VARCHAR(20)         NULL,
  totp_secret   VARCHAR(64)         NULL COMMENT 'Google Authenticator secret key',
  totp_enabled  TINYINT(1)          NOT NULL DEFAULT 0,
  is_active     TINYINT(1)          NOT NULL DEFAULT 1,
  created_at    DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── Spaces ───────────────────────────────────────────────────
CREATE TABLE spaces (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  type        ENUM('Food & Beverage','Retail','Services','Other') NOT NULL DEFAULT 'Food & Beverage',
  location    VARCHAR(255) NOT NULL,
  is_active   TINYINT(1)   NOT NULL DEFAULT 1,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── Bookings ─────────────────────────────────────────────────
CREATE TABLE bookings (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  student_id  INT          NOT NULL,
  space_id    INT          NOT NULL,
  date        DATE         NOT NULL,
  time_slot   VARCHAR(50)  NOT NULL DEFAULT '8:00 AM - 5:00 PM',
  purpose     VARCHAR(255) NOT NULL,
  status      ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  reviewed_by INT          NULL COMMENT 'Admin user id who approved/rejected',
  reviewed_at DATETIME     NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (space_id)   REFERENCES spaces(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ── Products ─────────────────────────────────────────────────
CREATE TABLE products (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  student_id  INT            NOT NULL COMMENT 'Products belong to a student',
  name        VARCHAR(100)   NOT NULL,
  price       DECIMAL(10,2)  NOT NULL,
  category    ENUM('Food','Drinks','Snacks','Others') NOT NULL DEFAULT 'Food',
  is_active   TINYINT(1)     NOT NULL DEFAULT 1,
  created_at  DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ── Transactions ─────────────────────────────────────────────
CREATE TABLE transactions (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  booking_id    INT           NOT NULL,
  student_id    INT           NOT NULL,
  reference     VARCHAR(30)   NOT NULL UNIQUE,
  subtotal      DECIMAL(10,2) NOT NULL,
  tax_amount    DECIMAL(10,2) NOT NULL,
  discount      DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  total         DECIMAL(10,2) NOT NULL,
  cash_received DECIMAL(10,2) NOT NULL,
  change_amount DECIMAL(10,2) NOT NULL,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id)  REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id)  REFERENCES users(id) ON DELETE CASCADE
);

-- ── Transaction Items ─────────────────────────────────────────
CREATE TABLE transaction_items (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  transaction_id INT           NOT NULL,
  product_id     INT           NULL,
  product_name   VARCHAR(100)  NOT NULL COMMENT 'Snapshot in case product is deleted',
  quantity       INT           NOT NULL,
  unit_price     DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id)     REFERENCES products(id) ON DELETE SET NULL
);

-- ── Audit Log ────────────────────────────────────────────────
CREATE TABLE audit_log (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT          NULL,
  action      VARCHAR(100) NOT NULL COMMENT 'e.g. LOGIN, LOGOUT, APPROVE_BOOKING',
  description TEXT         NULL,
  ip_address  VARCHAR(45)  NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ── Sessions ─────────────────────────────────────────────────
CREATE TABLE sessions (
  id         VARCHAR(128) PRIMARY KEY,
  user_id    INT          NOT NULL,
  ip_address VARCHAR(45)  NULL,
  user_agent VARCHAR(255) NULL,
  expires_at DATETIME     NOT NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ── Seed: Default admin account ───────────────────────────────
-- Password: Admin@1234 (bcrypt hashed — change immediately after first login)
INSERT INTO users (name, email, password_hash, role, totp_enabled) VALUES
('Admin UPTM', 'admin@uptm.edu.my', '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 0);

-- ── Seed: Sample spaces ───────────────────────────────────────
INSERT INTO spaces (name, type, location) VALUES
('Bazaar Zone A',     'Food & Beverage', 'Ground Floor, Block A'),
('Bazaar Zone B',     'Retail',          'Ground Floor, Block B'),
('Cafeteria Stall 1', 'Food & Beverage', 'Level 1, Main Cafeteria'),
('Cafeteria Stall 2', 'Food & Beverage', 'Level 1, Main Cafeteria'),
('Exhibition Space',  'Services',        'Level 2, Multipurpose Hall');
