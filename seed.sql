-- Sample Seed Data for PropertySphere Verification
INSERT INTO users (user_id, full_name, email, password_hash, role, phone) VALUES
('11111111-1111-1111-1111-111111111111', 'Rajesh Sharma', 'owner@propertysphere.com', '$2b$10$hashedpassword1', 'OWNER', '+91-9876543210'),
('22222222-2222-2222-2222-222222222222', 'Ananya Verma', 'broker@propertysphere.com', '$2b$10$hashedpassword2', 'BROKER', '+91-9876543211'),
('33333333-3333-3333-3333-333333333333', 'Vikram Rao', 'tenant@propertysphere.com', '$2b$10$hashedpassword3', 'TENANT', '+91-9876543212'),
('44444444-4444-4444-4444-444444444444', 'Suresh Nair', 'facility@propertysphere.com', '$2b$10$hashedpassword4', 'FACILITY_MANAGER', '+91-9876543213');

INSERT INTO properties (property_id, owner_id, broker_id, title, address, city, latitude, longitude, property_type) VALUES
('aaaa1111-aaaa-1111-aaaa-111111111111', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'Greenview Residency', '12th Main, Indiranagar', 'Bengaluru', 12.978400, 77.640800, 'APARTMENT');

INSERT INTO units (unit_id, property_id, unit_number, bedrooms, bathrooms, area_sqft, base_rent, deposit_amount, status) VALUES
('bbbb1111-bbbb-1111-bbbb-111111111111', 'aaaa1111-aaaa-1111-aaaa-111111111111', 'A-101', 2, 2.0, 1250, 35000.00, 150000.00, 'AVAILABLE'),
('bbbb2222-bbbb-2222-bbbb-222222222222', 'aaaa1111-aaaa-1111-aaaa-111111111111', 'A-102', 3, 3.0, 1800, 52000.00, 200000.00, 'AVAILABLE');