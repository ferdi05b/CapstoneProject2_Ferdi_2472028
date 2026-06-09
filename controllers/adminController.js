const bcrypt = require('bcryptjs');
const userModel = require('../models/userModel');
const roomModel = require('../models/roomModel');
const inventoryModel = require('../models/inventoryModel');
const procurementModel = require('../models/procurementModel');
const dashboard = async (req, res) => {
    try {
        const [users] = await userModel.countUsers();
        const [rooms] = await roomModel.countRooms();
        const [items] = await inventoryModel.countInventoryItems();
        const [procurements] = await procurementModel.countProcurements();

        res.render('admin/dashboard', {
            title: 'Dashboard Admin',
            stats: {
                users: users.total,
                rooms: rooms.total,
                items: items.total,
                procurements: procurements.total
            }
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const listUsers = async (req, res) => {
    try {
        const [users] = await userModel.getAllUsers();
        res.render('admin/users', { title: 'Manajemen Users', users });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const addUserPage = (req, res) => {
    res.render('admin/user-form', { title: 'Tambah User', user: null });
};
const addUser = async (req, res) => {
    const { username, password, nama_lengkap, email, role } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        await userModel.createUser(username, hashedPassword, nama_lengkap, email, role);
        res.redirect('/admin/users?msg=User berhasil ditambahkan');
    } catch (err) {
        res.status(400).render('admin/user-form', {
            title: 'Tambah User',
            user: null,
            error: err.message
        });
    }
};
const editUserPage = async (req, res) => {
    try {
        const [users] = await userModel.getUserById(req.params.id);
        if (users.length === 0) {
            return res.status(404).render('error', { title: 'Error', message: 'User tidak ditemukan' });
        }
        res.render('admin/user-form', { title: 'Edit User', user: users[0] });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const editUser = async (req, res) => {
    const { username, nama_lengkap, email, role, is_active } = req.body;
    try {
        await userModel.updateUser(req.params.id, {
            username,
            nama_lengkap,
            email,
            role,
            is_active: is_active ? 1 : 0,
            password: req.body.password
        });
        res.redirect('/admin/users?msg=User berhasil diperbarui');
    } catch (err) {
        res.status(400).render('error', { title: 'Error', message: err.message });
    }
};
const deleteUser = async (req, res) => {
    try {
        await userModel.deleteUser(req.params.id);
        res.redirect('/admin/users?msg=User berhasil dihapus');
    } catch (err) {
        res.status(400).render('error', { title: 'Error', message: err.message });
    }
};
const listRooms = async (req, res) => {
    try {
        const [rooms] = await roomModel.getAllRooms();
        res.render('admin/rooms', { title: 'Manajemen Ruangan', rooms });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const addRoomPage = (req, res) => {
    res.render('admin/room-form', { title: 'Tambah Ruangan', room: null });
};
const addRoom = async (req, res) => {
    const { room_code, room_name, description } = req.body;
    try {
        await roomModel.createRoom(room_code, room_name, description);
        res.redirect('/admin/rooms?msg=Ruangan berhasil ditambahkan');
    } catch (err) {
        res.status(400).render('admin/room-form', {
            title: 'Tambah Ruangan',
            room: null,
            error: err.message
        });
    }
};
const editRoomPage = async (req, res) => {
    try {
        const [rooms] = await roomModel.getRoomById(req.params.id);
        if (rooms.length === 0) {
            return res.status(404).render('error', { title: 'Error', message: 'Ruangan tidak ditemukan' });
        }
        res.render('admin/room-form', { title: 'Edit Ruangan', room: rooms[0] });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const editRoom = async (req, res) => {
    const { room_code, room_name, description } = req.body;
    try {
        await roomModel.updateRoom(req.params.id, room_code, room_name, description);
        res.redirect('/admin/rooms?msg=Ruangan berhasil diperbarui');
    } catch (err) {
        res.status(400).render('error', { title: 'Error', message: err.message });
    }
};
const deleteRoom = async (req, res) => {
    try {
        await roomModel.deleteRoom(req.params.id);
        res.redirect('/admin/rooms?msg=Ruangan berhasil dihapus');
    } catch (err) {
        res.status(400).render('error', { title: 'Error', message: err.message });
    }
};

module.exports = {
    dashboard,
    listUsers,
    addUserPage,
    addUser,
    editUserPage,
    editUser,
    deleteUser,
    listRooms,
    addRoomPage,
    addRoom,
    editRoomPage,
    editRoom,
    deleteRoom
};
