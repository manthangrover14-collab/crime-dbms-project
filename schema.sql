-- ============================================================
-- CRIMS DATABASE SCHEMA
-- Crime Record & Investigation Management System
-- ============================================================

-- Create and select the database
CREATE DATABASE IF NOT EXISTS crims_db;
USE crims_db;

-- ============================================================
-- TABLE: Cases
-- Stores all crime reports filed into the system.
-- ============================================================
CREATE TABLE IF NOT EXISTS Cases (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    crime_type      VARCHAR(100)  NOT NULL,
    description     TEXT          NOT NULL,
    status          ENUM('Open', 'Ongoing', 'Closed') NOT NULL DEFAULT 'Open',
    date_reported   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE: Officers
-- Stores all officer personnel records.
-- ============================================================
CREATE TABLE IF NOT EXISTS Officers (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(100)  NOT NULL,
    badge_number    VARCHAR(20)   NOT NULL UNIQUE,
    rank            VARCHAR(50)   NOT NULL
);

-- ============================================================
-- SEED DATA: Officers
-- ============================================================
INSERT INTO Officers (name, badge_number, rank) VALUES
('James Reeves',    'B-1041', 'Detective'),
('Priya Sharma',    'B-1102', 'Sergeant'),
('Marcus Cole',     'B-1089', 'Inspector'),
('Anita Desai',     'B-1205', 'Constable'),
('Raymond Ortiz',   'B-1310', 'Senior Detective');

-- ============================================================
-- SEED DATA: Cases
-- Sample investigation records for demonstration
-- ============================================================
INSERT INTO Cases (crime_type, description, status, date_reported) VALUES
('Robbery',     'Armed robbery at Central Market, suspect fled on foot.',         'Open',    '2025-06-01 08:30:00'),
('Cybercrime',  'Phishing attack targeting bank credentials of 200+ citizens.',   'Ongoing', '2025-06-03 14:00:00'),
('Robbery',     'Jewelry store burglary, CCTV footage secured.',                  'Ongoing', '2025-06-05 11:15:00'),
('Assault',     'Physical altercation outside Riverside Mall, two injured.',      'Closed',  '2025-05-28 19:45:00'),
('Cybercrime',  'Ransomware deployed on city hospital servers.',                  'Open',    '2025-06-07 09:00:00'),
('Fraud',       'Investment fraud scheme defrauding 50 residents.',               'Ongoing', '2025-06-08 10:30:00'),
('Robbery',     'Convenience store held up at gunpoint, cash stolen.',            'Closed',  '2025-05-30 22:00:00'),
('Vandalism',   'Historic monument defaced with graffiti near City Hall.',        'Open',    '2025-06-09 07:20:00'),
('Cybercrime',  'Data breach exposing personal records from municipal database.', 'Closed',  '2025-06-02 16:50:00'),
('Assault',     'Domestic violence report, victim in protective custody.',        'Ongoing', '2025-06-10 13:10:00');
