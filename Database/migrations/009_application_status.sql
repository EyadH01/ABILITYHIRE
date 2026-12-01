ALTER TABLE applyto ADD COLUMN status varchar(20) NOT NULL DEFAULT 'submitted';
ALTER TABLE applyto ADD COLUMN status_changed_at datetime DEFAULT NULL;
