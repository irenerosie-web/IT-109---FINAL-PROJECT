const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// PostgreSQL connection
const db = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

// Team routes
const teamRoutes = require('./routes/teamRoutes');
app.use('/api/team', teamRoutes(db));

// Home route
app.get('/', (req, res) => {
    res.json({
        message: 'Pokemon Team Builder API is running!'
    });
});

// Database connection test
app.get('/api/test-db', async (req, res) => {
    try {
        const result = await db.query('SELECT NOW()');

        res.json({
            message: 'PostgreSQL connected successfully!',
            time: result.rows[0].now,
        });
    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            message: 'Database connection failed.'
        });
    }
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});