require('dotenv').config();
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { authenticateToken, authorizeRoles, JWT_SECRET } = require('./src/middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Request ID & Structured Logging Middleware (Observability Requirement)
app.use((req, res, next) => {
    req.requestId = req.headers['x-request-id'] || uuidv4();
    res.setHeader('X-Request-ID', req.requestId);
    next();
});

// In-memory store pre-seeded with database/seed.sql records for immediate execution
const db = {
    users: [
        { user_id: '11111111-1111-1111-1111-111111111111', full_name: 'Rajesh Sharma', email: 'owner@propertysphere.com', role: 'OWNER' },
        { user_id: '22222222-2222-2222-2222-222222222222', full_name: 'Ananya Verma', email: 'broker@propertysphere.com', role: 'BROKER' },
        { user_id: '33333333-3333-3333-3333-333333333333', full_name: 'Vikram Rao', email: 'tenant@propertysphere.com', role: 'TENANT' },
        { user_id: '44444444-4444-4444-4444-444444444444', full_name: 'Suresh Nair', email: 'facility@propertysphere.com', role: 'FACILITY_MANAGER' }
    ],
    properties: [
        {
            property_id: 'aaaa1111-aaaa-1111-aaaa-111111111111',
            owner_id: '11111111-1111-1111-1111-111111111111',
            broker_id: '22222222-2222-2222-2222-222222222222',
            title: 'Greenview Residency',
            address: '12th Main, Indiranagar',
            city: 'Bengaluru',
            latitude: 12.9784,
            longitude: 77.6408,
            property_type: 'APARTMENT'
        }
    ],
    units: [
        { unit_id: 'bbbb1111-bbbb-1111-bbbb-111111111111', property_id: 'aaaa1111-aaaa-1111-aaaa-111111111111', unit_number: 'A-101', bedrooms: 2, bathrooms: 2, area_sqft: 1250, base_rent: 35000, deposit_amount: 150000, status: 'AVAILABLE' },
        { unit_id: 'bbbb2222-bbbb-2222-bbbb-222222222222', property_id: 'aaaa1111-aaaa-1111-aaaa-111111111111', unit_number: 'A-102', bedrooms: 3, bathrooms: 3, area_sqft: 1800, base_rent: 52000, deposit_amount: 200000, status: 'AVAILABLE' }
    ],
    inquiries: [],
    applications: [],
    leases: [],
    rent_schedules: [],
    payments: [],
    maintenance: []
};

// Health & Readiness Endpoint
app.get('/api/v1/health', (req, res) => {
    res.json({ status: 'UP', service: 'PropertySphere-Backend', timestamp: new Date().toISOString() });
});

// Auth Login (Generates JWT for any seeded role)
app.post('/api/v1/auth/login', (req, res) => {
    const { email } = req.body;
    const user = db.users.find(u => u.email === email);
    if (!user) return res.status(401).json({ success: false, error: 'Invalid credentials' });

    const token = jwt.sign({ user_id: user.user_id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ success: true, token, user });
});

// Assessment 02: Properties & Units Endpoints
app.get('/api/v1/properties', (req, res) => {
    const { city } = req.query;
    let results = db.properties;
    if (city) results = results.filter(p => p.city.toLowerCase() === city.toLowerCase());
    res.json({ success: true, count: results.length, data: results });
});

app.post('/api/v1/properties', authenticateToken, authorizeRoles('OWNER', 'ADMIN'), (req, res) => {
    const { title, address, city, latitude, longitude, property_type } = req.body;
    if (!title || !address || !city) return res.status(400).json({ success: false, error: 'Missing required fields' });

    const newProp = {
        property_id: uuidv4(),
        owner_id: req.user.user_id,
        title,
        address,
        city,
        latitude: latitude || 12.9716,
        longitude: longitude || 77.5946,
        property_type: property_type || 'APARTMENT'
    };
    db.properties.push(newProp);
    res.status(201).json({ success: true, data: newProp });
});

app.get('/api/v1/units', (req, res) => {
    const { status } = req.query;
    let results = db.units;
    if (status) results = results.filter(u => u.status === status.toUpperCase());
    res.json({ success: true, count: results.length, data: results });
});

// Assessment 07: Inquiry -> Application -> Lease Lifecycle Engine
app.post('/api/v1/inquiries', authenticateToken, authorizeRoles('TENANT'), (req, res) => {
    const { unit_id, message, visit_requested_date } = req.body;
    const inquiry = { inquiry_id: uuidv4(), unit_id, tenant_id: req.user.user_id, message, visit_requested_date, status: 'OPEN' };
    db.inquiries.push(inquiry);
    res.status(201).json({ success: true, data: inquiry });
});

// Prevent Duplicate Active Applications (Capstone & Incident Rule)
app.post('/api/v1/applications', authenticateToken, authorizeRoles('TENANT'), (req, res) => {
    const { unit_id, monthly_income, employment_status } = req.body;
    const unit = db.units.find(u => u.unit_id === unit_id);
    if (!unit || unit.status !== 'AVAILABLE') {
        return res.status(400).json({ success: false, error: 'Unit is not available for application' });
    }

    const duplicate = db.applications.find(
        a => a.unit_id === unit_id && a.tenant_id === req.user.user_id && ['PENDING', 'UNDER_REVIEW', 'APPROVED'].includes(a.status)
    );
    if (duplicate) {
        return res.status(409).json({ success: false, error: 'Duplicate active application detected for this unit' });
    }

    const appRecord = {
        application_id: uuidv4(),
        unit_id,
        tenant_id: req.user.user_id,
        monthly_income,
        employment_status,
        status: 'PENDING',
        submitted_at: new Date().toISOString()
    };
    db.applications.push(appRecord);
    res.status(201).json({ success: true, data: appRecord });
});

// Approve Application & Create Lease (Prevents Overlapping Leases)
app.post('/api/v1/leases', authenticateToken, authorizeRoles('OWNER', 'BROKER', 'ADMIN'), (req, res) => {
    const { application_id, start_date, end_date } = req.body;
    const application = db.applications.find(a => a.application_id === application_id);
    if (!application) return res.status(404).json({ success: false, error: 'Application not found' });

    const overlappingLease = db.leases.find(l => l.unit_id === application.unit_id && l.status === 'ACTIVE');
    if (overlappingLease) {
        return res.status(409).json({ success: false, error: 'Unit already has an active lease. Overlapping leases are prohibited.' });
    }

    const unit = db.units.find(u => u.unit_id === application.unit_id);
    application.status = 'APPROVED';
    unit.status = 'OCCUPIED';

    const lease = {
        lease_id: uuidv4(),
        unit_id: unit.unit_id,
        tenant_id: application.tenant_id,
        application_id,
        start_date,
        end_date,
        monthly_rent: unit.base_rent,
        security_deposit: unit.deposit_amount,
        status: 'ACTIVE',
        esign_sandbox_status: 'SIGNED_SANDBOX'
    };
    db.leases.push(lease);

    // Auto-generate first rent schedule
    const schedule = {
        schedule_id: uuidv4(),
        lease_id: lease.lease_id,
        due_date: start_date,
        amount_due: unit.base_rent,
        amount_paid: 0,
        status: 'DUE'
    };
    db.rent_schedules.push(schedule);

    res.status(201).json({ success: true, lease, initial_rent_schedule: schedule });
});

// Assessment 08: Payment Sandbox & Rent Ledger
app.post('/api/v1/payments/sandbox', authenticateToken, authorizeRoles('TENANT'), (req, res) => {
    const { schedule_id, amount } = req.body;
    const schedule = db.rent_schedules.find(s => s.schedule_id === schedule_id);
    if (!schedule) return res.status(404).json({ success: false, error: 'Rent schedule not found' });

    if (Number(amount) !== Number(schedule.amount_due - schedule.amount_paid)) {
        return res.status(400).json({ success: false, error: 'Rent payment mismatch: amount must match remaining balance' });
    }

    schedule.amount_paid += Number(amount);
    schedule.status = 'PAID';

    const payment = {
        payment_id: uuidv4(),
        schedule_id,
        tenant_id: req.user.user_id,
        amount: Number(amount),
        transaction_ref: `SANDBOX-TXN-${Date.now()}`,
        paid_at: new Date().toISOString()
    };
    db.payments.push(payment);
    res.status(201).json({ success: true, data: payment, schedule });
});

// Maintenance Requests (Facility Management)
app.post('/api/v1/maintenance', authenticateToken, authorizeRoles('TENANT', 'FACILITY_MANAGER'), (req, res) => {
    const { unit_id, issue_title, description, priority } = req.body;
    const ticket = {
        ticket_id: uuidv4(),
        unit_id,
        reported_by: req.user.user_id,
        issue_title,
        description,
        priority: priority || 'MEDIUM',
        status: 'OPEN',
        created_at: new Date().toISOString()
    };
    db.maintenance.push(ticket);
    res.status(201).json({ success: true, data: ticket });
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`PropertySphere Backend running on port ${PORT}`);
    });
}

module.exports = app;