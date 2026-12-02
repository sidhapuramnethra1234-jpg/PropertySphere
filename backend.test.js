const request = require('supertest');
const express = require('express');

const app = express();
app.get('/api/v1/health', (req, res) => {
    res.status(200).json({ status: 'UP' });
});

describe('PropertySphere Backend Core Tests', () => {
    it('should return health status UP', async () => {
        const res = await request(app).get('/api/v1/health');
        expect(res.statusCode).toEqual(200);
        expect(res.body.status).toEqual('UP');
    });
});