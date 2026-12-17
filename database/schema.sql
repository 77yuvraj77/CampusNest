CREATE DATABASE IF NOT EXISTS campusnest CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE campusnest;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('student','admin') NOT NULL DEFAULT 'student',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS properties (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  city VARCHAR(80) NOT NULL,
  locality VARCHAR(120) NOT NULL,
  address VARCHAR(255) NOT NULL,
  property_type ENUM('PG','Hostel','Shared Room') NOT NULL,
  gender_policy ENUM('Any','Male','Female') NOT NULL DEFAULT 'Any',
  monthly_rent DECIMAL(10,2) UNSIGNED NOT NULL,
  deposit DECIMAL(10,2) UNSIGNED NOT NULL DEFAULT 0,
  available_beds SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  description TEXT NOT NULL,
  amenities JSON NOT NULL,
  image_url VARCHAR(500) DEFAULT NULL,
  contact_name VARCHAR(100) NOT NULL,
  contact_phone VARCHAR(25) NOT NULL,
  featured TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('published','archived') NOT NULL DEFAULT 'published',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_properties_city_status (city, status),
  INDEX idx_properties_rent (monthly_rent),
  INDEX idx_properties_type (property_type)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS favorites (
  user_id INT UNSIGNED NOT NULL,
  property_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, property_id),
  CONSTRAINT fk_favorites_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_favorites_property FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS inquiries (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  property_id INT UNSIGNED NOT NULL,
  message VARCHAR(1200) NOT NULL,
  status ENUM('new','contacted','closed') NOT NULL DEFAULT 'new',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_inquiries_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_inquiries_property FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  INDEX idx_inquiries_status (status)
) ENGINE=InnoDB;
