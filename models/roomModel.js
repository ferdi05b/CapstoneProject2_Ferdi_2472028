const db = require('../config/database');
const countRooms = () => db.query('SELECT COUNT(*) as total FROM rooms');
const getAllRooms = () => db.query('SELECT * FROM rooms ORDER BY room_code ASC');
const getRoomById = (id) => db.query('SELECT * FROM rooms WHERE id = ?', [id]);
const createRoom = (room_code, room_name, description) => db.query(
    'INSERT INTO rooms (room_code, room_name, description) VALUES (?, ?, ?)',
    [room_code, room_name, description]
);
const updateRoom = (id, room_code, room_name, description) => db.query(
    'UPDATE rooms SET room_code = ?, room_name = ?, description = ? WHERE id = ?',
    [room_code, room_name, description, id]
);
const deleteRoom = (id) => db.query('DELETE FROM rooms WHERE id = ?', [id]);

module.exports = {
    countRooms,
    getAllRooms,
    getRoomById,
    createRoom,
    updateRoom,
    deleteRoom
};
