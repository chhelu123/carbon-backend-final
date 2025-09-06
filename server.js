const express = require('express');
const cors = require('cors');
const multer = require('multer');
const connectDB = require('./config/database');
require('dotenv').config();

// Connect to MongoDB
connectDB();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const upload = multer({ dest: 'uploads/' });

// Root route
app.get('/', (req, res) => {
    res.json({ message: 'Blue Carbon MRV Backend API', status: 'running' });
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/restoration', require('./routes/restoration'));
app.use('/api/verification', require('./routes/verification'));
app.use('/api/credits', require('./routes/credits'));
app.use('/api/marketplace', require('./routes/marketplace'));
app.use('/api/portfolio', require('./routes/portfolio'));

// Handle favicon and other static requests
app.get('/favicon.ico', (req, res) => res.status(204).end());
app.use('*', (req, res) => res.status(404).json({ error: 'Route not found' }));

app.listen(PORT, () => {
    console.log(`Blue Carbon Backend running on port ${PORT}`);
});