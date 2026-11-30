const readingsRoutes = require('./routes/readings');
const reportsRoutes = require('./routes/reports');
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/readings', readingsRoutes);
app.use('/api/reports', reportsRoutes);

app.get('/health', (req,res) => {
    res.json({status: 'ok'});
});

module.exports = app;