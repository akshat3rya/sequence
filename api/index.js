const express = require('express');
const cookieParser = require('cookie-parser');

const routes = require('../server/routes');

const app = express();

app.use(express.json());
app.use(cookieParser());

// IMPORTANT: mount routes at root (Vercel already routes /api/* here)
app.use('/api', routes);

module.exports = app;
