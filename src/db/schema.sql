-- Warehouse Management System Database Schema for PostgreSQL

-- Drop tables if they exist to allow clean migrations
DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Users & Employees Table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'Employee',
    status VARCHAR(50) DEFAULT 'Active',
    reset_otp VARCHAR(6),
    otp_expiry TIMESTAMP,
    failed_login_attempts INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Profiles Table
CREATE TABLE profiles (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    phone VARCHAR(20),
    location VARCHAR(255),
    age INT,
    photo_url VARCHAR(255),
    joined_date VARCHAR(50), 
    bio TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);



-- Initial Admin Seed
INSERT INTO users (name, email, password, role) 
VALUES ('Prem Chari', 'premsanjukumar01@gmail.com', 'Prem@velankani12', 'System Admin');
