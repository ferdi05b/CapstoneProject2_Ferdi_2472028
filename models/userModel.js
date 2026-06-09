const db = require('../config/database');
const countUsers = () => db.query('SELECT COUNT(*) as total FROM users');
const getAllUsers = () => db.query('SELECT * FROM users ORDER BY created_at DESC');
const getUserById = (id) => db.query('SELECT * FROM users WHERE id = ?', [id]);
const createUser = (username, password, nama_lengkap, email, role) => db.query(
    'INSERT INTO users (username, password, nama_lengkap, email, role) VALUES (?, ?, ?, ?, ?)',
    [username, password, nama_lengkap, email, role]
);
const updateUser = async (id, data) => {
    if (data.password && data.password.trim()) {
        return db.query(
            'UPDATE users SET username = ?, password = ?, nama_lengkap = ?, email = ?, role = ?, is_active = ? WHERE id = ?',
            [data.username, data.password, data.nama_lengkap, data.email, data.role, data.is_active, id]
        );
    }
    return db.query(
        'UPDATE users SET username = ?, nama_lengkap = ?, email = ?, role = ?, is_active = ? WHERE id = ?',
        [data.username, data.nama_lengkap, data.email, data.role, data.is_active, id]
    );
};
const deleteUser = (id) => db.query('DELETE FROM users WHERE id = ?', [id]);
const getActiveUserByUsername = async (username) => {
    const [rows] = await db.query(
        'SELECT * FROM users WHERE username = ? AND is_active = 1',
        [username]
    );
    return rows[0] || null;
};

module.exports = {
    countUsers,
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    deleteUser,
    getActiveUserByUsername
};
