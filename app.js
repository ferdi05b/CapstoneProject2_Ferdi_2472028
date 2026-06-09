const express = require('express');
const path = require('path');
const session = require('express-session');
const db = require('./config/database');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const adminRoutes = require('./routes/admin');
const kepalLabRoutes = require('./routes/kepala-lab');
const ketuaProdiRoutes = require('./routes/ketua-prodi');
const stafAdminRoutes = require('./routes/staf-admin');
const stafLabRoutes = require('./routes/staf-lab');

const { authRequired } = require('./middleware/auth');

const app = express();

app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { 
        maxAge: 1000 * 60 * 60 * 24, 
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production'
    }
}));

app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    res.locals.currentYear = new Date().getFullYear();
    next();
});

//login
app.get('/login', (req, res) => {
    if (req.session.user) return res.redirect('/');
    const message = req.query.msg || null;
    const error = req.query.error || null;
    res.render('login', { title: 'Login - SIM-Lab', message, error });
});

app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    
    
    if (!username || !password) {
        return res.redirect('/login?error=Username dan password harus diisi');
    }

    try {
        const [rows] = await db.query('SELECT * FROM users WHERE username = ? AND is_active = 1', [username]);
        
        if (rows.length === 0) {
            return res.redirect('/login?error=Username atau password salah');
        }

        const user = rows[0];
        const match = await bcrypt.compare(password, user.password);
        
        if (!match) {
            return res.redirect('/login?error=Username atau password salah');
        }

        req.session.user = {
            id: user.id,
            username: user.username,
            nama_lengkap: user.nama_lengkap,
            email: user.email,
            role: user.role
        };

        switch (user.role) {
            case 'admin':
                return res.redirect('/admin/dashboard');
            case 'kepala_lab':
                return res.redirect('/kepala-lab/dashboard');
            case 'ketua_prodi':
                return res.redirect('/ketua-prodi/dashboard');
            case 'staf_admin':
                return res.redirect('/staf-admin/dashboard');
            case 'staf_lab':
                return res.redirect('/staf-lab/dashboard');
            default:
                return res.redirect('/');
        }
    } catch (err) {
        console.error(err);
        res.redirect('/login?error=Terjadi kesalahan saat login');
    }
});

// Logout
app.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) console.error(err);
        res.redirect('/login?msg=Anda berhasil logout');
    });
});

app.get('/', authRequired, (req, res) => {
    const user = req.session.user;
    
    switch (user.role) {
        case 'admin':
            return res.redirect('/admin/dashboard');
        case 'kepala_lab':
            return res.redirect('/kepala-lab/dashboard');
        case 'ketua_prodi':
            return res.redirect('/ketua-prodi/dashboard');
        case 'staf_admin':
            return res.redirect('/staf-admin/dashboard');
        case 'staf_lab':
            return res.redirect('/staf-lab/dashboard');
        default:
            return res.redirect('/login');
    }
});

app.use('/admin', adminRoutes);
app.use('/kepala-lab', kepalLabRoutes);
app.use('/ketua-prodi', ketuaProdiRoutes);
app.use('/staf-admin', stafAdminRoutes);
app.use('/staf-lab', stafLabRoutes);

app.get('/error', (req, res) => {
    res.render('error', {
        title: 'Error',
        message: req.query.msg || 'Terjadi kesalahan'
    });
});

app.use((req, res) => {
    res.status(404).render('error', {
        title: '404 - Halaman Tidak Ditemukan',
        message: 'Halaman yang Anda cari tidak ditemukan'
    });
});

app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).render('error', {
        title: 'Server Error',
        message: 'Terjadi kesalahan pada server: ' + err.message
    });
});

// Start Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    
});