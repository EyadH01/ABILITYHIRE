ALTER TABLE job ADD COLUMN job_type varchar(20) DEFAULT NULL;
ALTER TABLE job ADD COLUMN accommodation_tags varchar(255) DEFAULT NULL;
ALTER TABLE job ADD COLUMN workplace_address varchar(255) DEFAULT NULL;
ALTER TABLE job ADD COLUMN workplace_latitude double DEFAULT NULL;
ALTER TABLE job ADD COLUMN workplace_longitude double DEFAULT NULL;
ALTER TABLE job ADD COLUMN workplace_location_source varchar(20) DEFAULT NULL;
