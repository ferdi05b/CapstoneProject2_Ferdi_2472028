const bcrypt = require('bcryptjs');
const userModel = require('../models/userModel');

const redirectByRole = (res, role) => {
    switch (role) {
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
};
const loginPage = (req, res) => {
    if (req.session.user) return redirectByRole(res, req.session.user.role);
    const message = req.query.msg || null;
    const error = req.query.error || null;
    res.render('login', { title: 'Login - SIM-Lab', message, error });
};
const login = async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.redirect('/login?error=Username dan password harus diisi');
    }

    try {
        const user = await userModel.getActiveUserByUsername(username);

        if (!user) {
            return res.redirect('/login?error=Username atau password salah');
        }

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

        return redirectByRole(res, user.role);
    } catch (err) {
        console.error(err);
        res.redirect('/login?error=Terjadi kesalahan saat login');
    }
};
const logout = (req, res) => {
    req.session.destroy((err) => {
        if (err) console.error(err);
        res.redirect('/login?msg=Anda berhasil logout');
    });
};
const landing = (req, res) => {
    const user = req.session.user;
    if (!user) return res.redirect('/login');
    return redirectByRole(res, user.role);
};

module.exports = {
    loginPage,
    login,
    logout,
    landing
};
