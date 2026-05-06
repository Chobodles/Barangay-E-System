-- ============================================================
-- Barangay E-System — Supabase Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Residents
CREATE TABLE IF NOT EXISTS resident_information (
  resident_id SERIAL PRIMARY KEY,
  first_name VARCHAR(20) NOT NULL,
  last_name VARCHAR(20) NOT NULL,
  middle_name VARCHAR(20),
  birthday DATE,
  age INT,
  sex CHAR(1) CHECK (sex IN ('M','F','O')),
  civil_status VARCHAR(20),
  contact_number VARCHAR(15),
  birthplace VARCHAR(100),
  length_of_stay_years INT DEFAULT 0,
  length_of_stay_months INT DEFAULT 0 CHECK (length_of_stay_months BETWEEN 0 AND 11),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Documents master list
CREATE TABLE IF NOT EXISTS documents (
  document_id SERIAL PRIMARY KEY,
  document_name VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL,
  price DECIMAL(10,2) DEFAULT 0.00
);

-- Insert 30 document types
INSERT INTO documents (document_name, category, price) VALUES
  ('Barangay Clearance','General',50.00),
  ('Certificate of Residency','General',50.00),
  ('Certificate of Indigency','General',0.00),
  ('Certificate of Good Moral Character','General',50.00),
  ('Barangay Business Clearance','Business',200.00),
  ('Certificate of No Business','Business',50.00),
  ('Business Renewal Clearance','Business',200.00),
  ('Certificate for Solo Parent','Special',0.00),
  ('Certificate for PWD','Special',0.00),
  ('Certificate for Senior Citizen','Special',0.00),
  ('Certificate of Live-In','General',50.00),
  ('Certificate of First Time Job Seeker','General',0.00),
  ('Certificate of Cohabitation','General',50.00),
  ('Certificate for SSS','General',50.00),
  ('Certificate for PhilHealth','General',50.00),
  ('Certificate for Pag-IBIG','General',50.00),
  ('Certificate for Postal ID','General',50.00),
  ('Certificate for Passport','General',50.00),
  ('Certificate for Bank','General',50.00),
  ('Certificate for School','General',0.00),
  ('Certificate for Scholarship','General',0.00),
  ('Certificate for Travel Abroad','General',100.00),
  ('Certificate for Court Use','Legal',100.00),
  ('Certificate for Police Clearance','Legal',50.00),
  ('Certificate for NBI Clearance','Legal',50.00),
  ('Certificate of Death','Legal',50.00),
  ('Certificate of Late Registration','Legal',100.00),
  ('Certificate for Medical Assistance','Special',0.00),
  ('Certificate for Financial Assistance','Special',0.00),
  ('Certificate for Livelihood Program','Special',0.00)
ON CONFLICT DO NOTHING;

-- Document requests
CREATE TABLE IF NOT EXISTS document_request (
  request_id SERIAL PRIMARY KEY,
  resident_id INT REFERENCES resident_information(resident_id),
  document_id INT REFERENCES documents(document_id),
  quantity INT DEFAULT 1,
  purpose TEXT,
  status VARCHAR(20) DEFAULT 'Pending' CHECK (status IN ('Pending','Processing','Ready','Released')),
  date DATE DEFAULT CURRENT_DATE,
  date_released DATE,
  id_image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document reference numbers
CREATE TABLE IF NOT EXISTS document_reference_number (
  id SERIAL PRIMARY KEY,
  request_id INT REFERENCES document_request(request_id),
  reference_number VARCHAR(20) UNIQUE NOT NULL
);

-- Blotter records
CREATE TABLE IF NOT EXISTS blotter (
  blotter_id SERIAL PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  age SMALLINT,
  civil_status VARCHAR(20) CHECK (civil_status IN ('Single','Married','Widowed','Separated','Annulled')),
  address VARCHAR(255),
  occupation VARCHAR(100),
  petsa DATE,
  oras TIME,
  complaint_against VARCHAR(150),
  complaint_type VARCHAR(100),
  complaint_details TEXT,
  status VARCHAR(20) DEFAULT 'Pending' CHECK (status IN ('Pending','Scheduled','Resolved','Escalated')),
  id_image_url TEXT,
  date_submitted DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Blotter details / schedules
CREATE TABLE IF NOT EXISTS blotter_details (
  detail_id SERIAL PRIMARY KEY,
  blotter_id INT REFERENCES blotter(blotter_id),
  schedule_date_1 DATE,
  schedule_time_1 TIME,
  schedule_details_1 TEXT,
  schedule_outcome_1 VARCHAR(50),
  schedule_date_2 DATE,
  schedule_time_2 TIME,
  schedule_details_2 TEXT,
  schedule_outcome_2 VARCHAR(50),
  schedule_date_3 DATE,
  schedule_time_3 TIME,
  schedule_details_3 TEXT,
  schedule_outcome_3 VARCHAR(50),
  resolution_notes TEXT,
  presiding_kagawad VARCHAR(100),
  secretary_name VARCHAR(100),
  date_resolved DATE,
  date_escalated DATE
);

-- Blotter reference numbers
CREATE TABLE IF NOT EXISTS blotter_reference_number (
  id SERIAL PRIMARY KEY,
  blotter_id INT REFERENCES blotter(blotter_id),
  reference_number VARCHAR(20) UNIQUE NOT NULL
);

-- Admin users
CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(100),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default admin (password: admin123)
INSERT INTO admin_users (username, password_hash, full_name)
VALUES ('admin', 'admin123', 'Barangay Admin')
ON CONFLICT DO NOTHING;

-- Storage bucket for ID images (run separately in Supabase dashboard)
-- CREATE BUCKET id_uploads (public: false)

-- Row Level Security (optional - disable for simplicity in dev)
-- ALTER TABLE blotter DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE document_request DISABLE ROW LEVEL SECURITY;
