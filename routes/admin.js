const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authorize } = require('../middleware/auth');


router.get('/dashboard', authorize('admin'), async (req, res) => {
    try {
        const [users] = await db.query('SELECT COUNT(*) as total FROM users');
        const [rooms] = await db.query('SELECT COUNT(*) as total FROM rooms');
        const [items] = await db.query('SELECT COUNT(*) as total FROM inventory_items');
        const [procurements] = await db.query('SELECT COUNT(*) as total FROM procurements');

        res.render('admin/dashboard', {
            title: 'Dashboard Admin',
            stats: {
                users: users[0].total,
                rooms: rooms[0].total,
                items: items[0].total,
                procurements: procurements[0].total
            }
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
});

// List Users
router.get('/users', authorize('admin'), async (req, res) => {
    try {
        const [users] = await db.query('SELECT * FROM users ORDER BY created_at DESC');
        res.render('admin/users', { title: 'Manajemen Users', users });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
});

// Add User (GET)
router.get('/users/add', authorize('admin'), (req, res) => {
    res.render('admin/user-form', { title: 'Tambah User', user: null });
});

// Add User (POST)
router.post('/users/add', authorize('admin'), async (req, res) => {
    const { username, password, nama_lengkap, email, role } = req.body;
    try {
        const bcrypt = require('bcryptjs');
        const hashedPassword = await bcrypt.hash(password, 10);
        
        await db.query(
            'INSERT INTO users (username, password, nama_lengkap, email, role) VALUES (?, ?, ?, ?, ?)',
            [username, hashedPassword, nama_lengkap, email, role]
        );
        
        res.redirect('/admin/users?msg=User berhasil ditambahkan');
    } catch (err) {
        res.status(400).render('admin/user-form', { 
            title: 'Tambah User', 
            user: null, 
            error: err.message 
        });
    }
});

// Edit User (GET)
router.get('/users/:id/edit', authorize('admin'), async (req, res) => {
    try {
        const [users] = await db.query('SELECT * FROM users WHERE id = ?', [req.params.id]);
        if (users.length === 0) {
            return res.status(404).render('error', { title: 'Error', message: 'User tidak ditemukan' });
        }
        res.render('admin/user-form', { title: 'Edit User', user: users[0] });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
});

// Edit User (POST)
router.post('/users/:id/edit', authorize('admin'), async (req, res) => {
    const { username, nama_lengkap, email, role, is_active } = req.body;
    try {
        let query = 'UPDATE users SET username = ?, nama_lengkap = ?, email = ?, role = ?, is_active = ? WHERE id = ?';
        let params = [username, nama_lengkap, email, role, is_active ? 1 : 0, req.params.id];
        
        if (req.body.password && req.body.password.trim()) {
            const bcrypt = require('bcryptjs');
            const hashedPassword = await bcrypt.hash(req.body.password, 10);
            query = 'UPDATE users SET username = ?, password = ?, nama_lengkap = ?, email = ?, role = ?, is_active = ? WHERE id = ?';
            params = [username, hashedPassword, nama_lengkap, email, role, is_active ? 1 : 0, req.params.id];
        }
        
        await db.query(query, params);
        res.redirect('/admin/users?msg=User berhasil diperbarui');
    } catch (err) {
        res.status(400).render('error', { title: 'Error', message: err.message });
    }
});

// Delete User
router.post('/users/:id/delete', authorize('admin'), async (req, res) => {
    try {
        await db.query('DELETE FROM users WHERE id = ?', [req.params.id]);
        res.redirect('/admin/users?msg=User berhasil dihapus');
    } catch (err) {
        res.status(400).render('error', { title: 'Error', message: err.message });
    }
});

// List Rooms
router.get('/rooms', authorize('admin'), async (req, res) => {
    try {
        const [rooms] = await db.query('SELECT * FROM rooms ORDER BY room_code ASC');
        res.render('admin/rooms', { title: 'Manajemen Ruangan', rooms });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
});

// Add Room (GET)
router.get('/rooms/add', authorize('admin'), (req, res) => {
    res.render('admin/room-form', { title: 'Tambah Ruangan', room: null });
});

// Add Room (POST)
router.post('/rooms/add', authorize('admin'), async (req, res) => {
    const { room_code, room_name, description } = req.body;
    try {
        await db.query(
            'INSERT INTO rooms (room_code, room_name, description) VALUES (?, ?, ?)',
            [room_code, room_name, description]
        );
        res.redirect('/admin/rooms?msg=Ruangan berhasil ditambahkan');
    } catch (err) {
        res.status(400).render('admin/room-form', { 
            title: 'Tambah Ruangan', 
            room: null, 
            error: err.message 
        });
    }
});

// Edit Room (GET)
router.get('/rooms/:id/edit', authorize('admin'), async (req, res) => {
    try {
        const [rooms] = await db.query('SELECT * FROM rooms WHERE id = ?', [req.params.id]);
        if (rooms.length === 0) {
            return res.status(404).render('error', { title: 'Error', message: 'Ruangan tidak ditemukan' });
        }
        res.render('admin/room-form', { title: 'Edit Ruangan', room: rooms[0] });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
});

// Edit Room (POST)
router.post('/rooms/:id/edit', authorize('admin'), async (req, res) => {
    const { room_code, room_name, description } = req.body;
    try {
        await db.query(
            'UPDATE rooms SET room_code = ?, room_name = ?, description = ? WHERE id = ?',
            [room_code, room_name, description, req.params.id]
        );
        res.redirect('/admin/rooms?msg=Ruangan berhasil diperbarui');
    } catch (err) {
        res.status(400).render('error', { title: 'Error', message: err.message });
    }
});

// Delete Room
router.post('/rooms/:id/delete', authorize('admin'), async (req, res) => {
    try {
        await db.query('DELETE FROM rooms WHERE id = ?', [req.params.id]);
        res.redirect('/admin/rooms?msg=Ruangan berhasil dihapus');
    } catch (err) {
        res.status(400).render('error', { title: 'Error', message: err.message });
    }
});

module.exports = router;
