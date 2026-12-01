CREATE TABLE pending_signups (
    token_hash char(64) NOT NULL PRIMARY KEY,
    first_name varchar(255) NOT NULL,
    last_name varchar(255) NOT NULL,
    email varchar(255) NOT NULL,
    password_hash varchar(255) NOT NULL,
    role varchar(10) NOT NULL,
    rejected_attempts int NOT NULL DEFAULT 0,
    expires_at datetime NOT NULL
);
CREATE TABLE pending_password_resets (
    token_hash char(64) NOT NULL PRIMARY KEY,
    identifier varchar(255) NOT NULL,
    otp_hash varchar(255) NOT NULL,
    otp_attempts int NOT NULL DEFAULT 0,
    requested_at datetime NOT NULL,
    expires_at datetime NOT NULL,
    verified_at datetime DEFAULT NULL
);
CREATE INDEX pending_password_resets_identifier ON pending_password_resets (identifier, requested_at);
