const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const session = require('express-session');

const { ROOT_DIR, UPLOADS_DIR } = require('./src/config/env');
const { installGuard } = require('./src/middleware/installGuard');
const { restoreSessionFromCookie } = require('./src/middleware/auth');

const installRoutes = require('./src/routes/install');
const authRoutes = require('./src/routes/auth');
const apiRoutes = require('./src/routes/api');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

// Trust Wasmer Edge / reverse proxy headers
app.set('trust proxy', 1);

app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));
app.use(cookieParser());

app.use(
    session({
        secret: process.env.SESSION_SECRET || 'pedehr_default_session_secret_change_me',
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.COOKIE_SECURE === 'true',
            maxAge: 7 * 24 * 60 * 60 * 1000
        }
    })
);

// Health check endpoint for Wasmer Edge
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', runtime: 'express-mysql' });
});

// Static assets (Purno fonts, Aloha adapter JS, uploaded clinical files)
app.use('/assets', express.static(path.join(ROOT_DIR, 'public')));
app.use('/public', express.static(path.join(ROOT_DIR, 'public')));
app.use('/uploads', express.static(UPLOADS_DIR));

// Enforce Web Installer before app use & lock /install once completed
app.use(installGuard);

// Restore session from Remember-Me cookie when installed
app.use(restoreSessionFromCookie);

// Routes
app.use('/install', installRoutes);
app.use('/', authRoutes);
app.use('/api', apiRoutes);
app.use('/api.php', apiRoutes);

app.listen(PORT, HOST, () => {
    console.log(`Pediatric EHR (Express.js + MySQL) running at http://${HOST}:${PORT}`);
});
