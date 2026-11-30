ALTER TABLE accessible_locations ADD COLUMN category varchar(50) DEFAULT NULL;
ALTER TABLE accessible_locations ADD COLUMN city varchar(50) DEFAULT NULL;
ALTER TABLE accessible_locations ADD COLUMN source varchar(20) DEFAULT 'manual';
ALTER TABLE accessible_locations ADD COLUMN source_place_id varchar(100) DEFAULT NULL;
ALTER TABLE accessible_locations ADD COLUMN wheelchair_access varchar(10) DEFAULT NULL;
ALTER TABLE accessible_locations ADD COLUMN last_synced_at datetime DEFAULT NULL;
CREATE UNIQUE INDEX accessible_locations_source_place ON accessible_locations (source, source_place_id);
CREATE INDEX accessible_locations_city_category ON accessible_locations (city, category);
