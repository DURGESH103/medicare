-- Run once as a MySQL administrator. Change the password first.
CREATE DATABASE IF NOT EXISTS medicare_db CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER IF NOT EXISTS 'medicare'@'localhost' IDENTIFIED BY 'CHANGE_ME';
GRANT ALL PRIVILEGES ON medicare_db.* TO 'medicare'@'localhost';
-- Lets `manage.py test` create its own temporary database. Leave out in production.
GRANT ALL PRIVILEGES ON test_medicare_db.* TO 'medicare'@'localhost';
