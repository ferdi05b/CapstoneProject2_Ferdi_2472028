const db = require('../config/database');

const getActiveInventoryItemsWithCategoryAndRoom = () => db.query(
    `SELECT i.*, c.category_name AS category, r.room_name AS room
     FROM inventory_items i
     LEFT JOIN inventory_categories c ON i.category_id = c.id
     LEFT JOIN rooms r ON i.room_id = r.id
     WHERE i.status = 'aktif'`
);

const getActiveInventoryItemsWithCategoryAndRoomByRoom = (roomId) => db.query(
    `SELECT i.*, c.category_name AS category, r.room_name AS room
     FROM inventory_items i
     LEFT JOIN inventory_categories c ON i.category_id = c.id
     LEFT JOIN rooms r ON i.room_id = r.id
     WHERE i.status = 'aktif' AND i.room_id = ?
     ORDER BY i.item_name ASC`,
    [roomId]
);


const countActiveInventoryItems = () => db.query('SELECT COUNT(*) as total FROM inventory_items WHERE status = ?', ['aktif']);

const getAllRooms = () => db.query('SELECT * FROM rooms');

const getInventoryItemById = (id) => db.query('SELECT * FROM inventory_items WHERE id = ?', [id]);

const findInventoryItemByNameAndRoom = (conn, name, room_id) => conn.query('SELECT * FROM inventory_items WHERE item_name = ? AND room_id = ?', [name, room_id]);

const updateInventoryItemMeta = (conn, id, data) => conn.query(
    `UPDATE inventory_items
     SET label_code = COALESCE(NULLIF(?, ''), label_code),
         qr_code = COALESCE(NULLIF(?, ''), qr_code),
         photo_url = COALESCE(NULLIF(?, ''), photo_url),
         notes = COALESCE(NULLIF(?, ''), notes)
     WHERE id = ?`,
    [data.label_code || '', data.qr_code || '', data.photo_url || '', data.notes || '', id]
);

const createInventoryItem = (conn, data) => conn.query(
    `INSERT INTO inventory_items (item_code, item_name, category_id, room_id, quantity, unit_price, purchase_date, status, label_code, qr_code, photo_url, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [data.item_code, data.item_name, data.category_id, data.room_id, data.quantity || 0, data.unit_price || 0, data.purchase_date || null, data.status || 'aktif', data.label_code || null, data.qr_code || null, data.photo_url || null, data.notes || null]
);

const updateInventoryItemQuantity = (conn, id, addedQuantity) => conn.query('UPDATE inventory_items SET quantity = quantity + ? WHERE id = ?', [addedQuantity, id]);

const getInventoryItemsWithDetails = () => db.query(
    `SELECT i.*, c.category_name AS category, r.room_name, r.room_name AS room
     FROM inventory_items i
     LEFT JOIN inventory_categories c ON i.category_id = c.id
     LEFT JOIN rooms r ON i.room_id = r.id`
);

const updateInventoryItemLabel = (id, label_code, qr_code, photo_url) => db.query(
    'UPDATE inventory_items SET label_code = ?, qr_code = ?, photo_url = ? WHERE id = ?',
    [label_code || null, qr_code || null, photo_url || null, id]
);

module.exports = {
    getActiveInventoryItemsWithCategoryAndRoom,
    getActiveInventoryItemsWithCategoryAndRoomByRoom,
    countActiveInventoryItems,
    getAllRooms,
    getInventoryItemById,
    findInventoryItemByNameAndRoom,
    updateInventoryItemMeta,
    createInventoryItem,
    updateInventoryItemQuantity,
    getInventoryItemsWithDetails,
    updateInventoryItemLabel
};

