
import express from 'express';
import session from 'express-session';
import sqlite3 from 'sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { TRANSLATIONS } from './translations_node';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import nunjucks from 'nunjucks';

const app = express();
const PORT = 3000;

console.log('Starting AutoRecon-Web server...');

// nunjucks setup
const env = nunjucks.configure('templates', {
    autoescape: true,
    express: app,
    watch: false // Disable watch in this environment
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
});

env.addFilter('strftime', (date, format) => {
    if (!date) return '';
    const d = new Date(date);
    // Simple mock strftime for common use in this app
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const h = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    const s = String(d.getSeconds()).padStart(2, '0');
    return format.replace('%Y', y).replace('%m', m).replace('%d', day).replace('%H', h).replace('%M', min).replace('%S', s);
});

app.set('view engine', 'html');

// Database Setup
const db = new sqlite3.Database('./recon.db');

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE,
        email TEXT UNIQUE,
        password_hash TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS recon_jobs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        target_domain TEXT,
        status TEXT DEFAULT 'pending',
        progress INTEGER DEFAULT 0,
        subdomains_count INTEGER DEFAULT 0,
        urls_count INTEGER DEFAULT 0,
        open_ports_count INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        completed_at DATETIME,
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS recon_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        job_id INTEGER,
        data_type TEXT,
        data_value TEXT,
        FOREIGN KEY(job_id) REFERENCES recon_jobs(id)
    )`);
});

// Middleware
app.use(express.static(path.join(__dirname, 'static')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
    secret: 'dev-key-1337',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 7 * 24 * 60 * 60 * 1000 }
}));

// Global context (Translations)
app.use((req, res, next) => {
    const lang = (req.session as any).lang || 'en';
    res.locals.t = (key: string) => {
        return TRANSLATIONS[lang]?.[key] || key;
    };
    res.locals.url_for = (name: string, opts: any = {}) => {
        const routes: any = {
            'dashboard': '/dashboard',
            'new_recon': '/new_recon',
            'case_study': '/case_study',
            'auth.logout': '/logout',
            'auth.login': '/login',
            'auth.register': '/register',
            'index': '/',
            'set_lang': `/set_lang/${opts.lang}`
        };
        if (name === 'view_job') return `/job/${opts.job_id}`;
        if (name === 'static') return `/${opts.filename}`;
        return routes[name] || '#';
    };
    res.locals.current_lang = lang;
    res.locals.user = req.session.user || null;
    res.locals.request = req;
    res.locals.get_flashed_messages = () => {
        const msgs = (req.session as any).messages || [];
        (req.session as any).messages = [];
        return msgs;
    };
    next();
});

const flash = (req: any, msg: string, category: string = 'info') => {
    if (!req.session.messages) req.session.messages = [];
    req.session.messages.push([category, msg]);
};

// Middleware: Auth Check
const isAuthenticated = (req: any, res: any, next: any) => {
    if (req.session.user) return next();
    res.redirect('/login');
};

// --- Routes ---

app.get('/', (req, res) => {
    if ((req.session as any).user) return res.redirect('/dashboard');
    res.redirect('/login');
});

app.get('/login', (req, res) => {
    res.render('login');
});

app.post('/login', (req, res) => {
    const { username, password } = req.body;
    db.get('SELECT * FROM users WHERE username = ?', [username], (err, user: any) => {
        if (user && bcrypt.compareSync(password, user.password_hash)) {
            (req.session as any).user = user;
            res.redirect('/dashboard');
        } else {
            flash(req, 'Invalid credentials', 'error');
            res.redirect('/login');
        }
    });
});

app.get('/register', (req, res) => {
    res.render('register');
});

app.post('/register', (req, res) => {
    const { username, email, password } = req.body;
    const hash = bcrypt.hashSync(password, 10);
    db.run('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)', [username, email, hash], (err) => {
        if (err) {
            flash(req, 'Registration failed', 'error');
            return res.redirect('/register');
        }
        flash(req, 'Account created!', 'success');
        res.redirect('/login');
    });
});

app.get('/logout', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/login');
    });
});

app.get('/set_lang/:lang', (req, res) => {
    const lang = req.params.lang;
    if (['en', 'ku'].includes(lang)) {
        (req.session as any).lang = lang;
    }
    res.redirect('back');
});

app.get('/dashboard', isAuthenticated, (req, res) => {
    const userId = (req.session as any).user.id;
    db.all('SELECT * FROM recon_jobs WHERE user_id = ? ORDER BY created_at DESC', [userId], (err, jobs) => {
        res.render('dashboard', { jobs });
    });
});

app.get('/new_recon', isAuthenticated, (req, res) => {
    res.render('new_recon');
});

app.post('/new_recon', isAuthenticated, (req, res) => {
    const userId = (req.session as any).user.id;
    const target = req.body.target_domain;
    
    if (!target) {
        flash(req, 'Target domain is required', 'error');
        return res.redirect('/new_recon');
    }

    db.run('INSERT INTO recon_jobs (user_id, target_domain, status) VALUES (?, ?, ?)', [userId, target, 'pending'], function(err) {
        if (err) return res.send('Error');
        const jobId = this.lastID;
        
        // Start simulation
        runSimulation(jobId, target);
        
        flash(req, 'Scan initiated', 'success');
        res.redirect('/dashboard');
    });
});

app.get('/job/:id', isAuthenticated, (req, res) => {
    const jobId = req.params.id;
    db.get('SELECT * FROM recon_jobs WHERE id = ?', [jobId], (err, job: any) => {
        if (!job || job.user_id !== (req.session as any).user.id) return res.redirect('/dashboard');
        
        db.all('SELECT * FROM recon_results WHERE job_id = ?', [jobId], (err, results) => {
            res.render('result', { job, results });
        });
    });
});

app.get('/api/job/:id/status', isAuthenticated, (req, res) => {
    db.get('SELECT * FROM recon_jobs WHERE id = ?', [req.params.id], (err, job: any) => {
        if (job) {
            res.json(job);
        } else {
            res.status(404).json({ error: 'Not found' });
        }
    });
});

app.get('/case_study', (req, res) => {
    res.render('case_study');
});

// Simulation Logic
async function runSimulation(jobId: number, target: string) {
    const steps = [
        { progress: 10, status: 'running' },
        { progress: 30, status: 'running' },
        { progress: 60, status: 'running' },
        { progress: 90, status: 'running' },
        { progress: 100, status: 'completed' }
    ];

    for (const step of steps) {
        await new Promise(r => setTimeout(r, 2000));
        db.run('UPDATE recon_jobs SET progress = ?, status = ? WHERE id = ?', [step.progress, step.status, jobId]);
    }

    // Add dummy results
    const results = [
        ['subdomain', `dev.${target}`],
        ['subdomain', `api.${target}`],
        ['subdomain', `mail.${target}`],
        ['port', '80/http (Apache)'],
        ['port', '443/https (Nginx)'],
        ['port', '3306/mysql (MySQL)']
    ];

    results.forEach(([type, val]) => {
        db.run('INSERT INTO recon_results (job_id, data_type, data_value) VALUES (?, ?, ?)', [jobId, type, val]);
    });

    db.run('UPDATE recon_jobs SET subdomains_count = 3, urls_count = 15, open_ports_count = 3, completed_at = CURRENT_TIMESTAMP WHERE id = ?', [jobId]);
}

// Error Handling
app.use((err: any, req: any, res: any, next: any) => {
    console.error('Critical Error:', err);
    res.status(500).send('Mission Failed: Internal Server Error');
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`AutoRecon-Web server initialized on port ${PORT}`);
});
