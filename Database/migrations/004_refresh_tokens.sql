CREATE TABLE refresh_tokens (
    token_hash char(64) NOT NULL PRIMARY KEY,
    family_id char(36) NOT NULL,
    user_id int NOT NULL,
    user_role varchar(10) NOT NULL,
    expires_at datetime NOT NULL,
    used_at datetime DEFAULT NULL
);
CREATE INDEX refresh_tokens_family ON refresh_tokens (family_id);
CREATE INDEX refresh_tokens_user ON refresh_tokens (user_id, user_role);
