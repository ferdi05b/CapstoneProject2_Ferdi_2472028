const db = require('../config/database');

const countPendingAssetReceipts = () => db.query('SELECT COUNT(*) as total FROM asset_received WHERE qr_code_generated = 0');

const countReceivedToday = () => db.query("SELECT COUNT(*) as total FROM asset_received WHERE DATE(received_date) = CURDATE()");

const createAssetReceipt = (conn, data) => conn.query(
    `INSERT INTO asset_received (procurement_item_id, inventory_item_id, received_quantity, received_date, received_by, label_code, qr_code_generated, photo_url, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [data.procurement_item_id, data.inventory_item_id || null, data.received_quantity, data.received_date || null, data.received_by, data.label_code || null, data.qr_code_generated || 0, data.photo_url || null, data.notes || null]
);

const getReceiptsForProcurement = (procurementId) => db.query(
    `SELECT ar.*, pi.item_name, ii.item_code, ii.qr_code, COALESCE(ar.photo_url, ii.photo_url) AS qr_photo_url, r.room_name, u.nama_lengkap AS received_by_name
     FROM asset_received ar
     JOIN procurement_items pi ON ar.procurement_item_id = pi.id
     LEFT JOIN inventory_items ii ON ar.inventory_item_id = ii.id
     LEFT JOIN rooms r ON ii.room_id = r.id
     LEFT JOIN users u ON ar.received_by = u.id
     WHERE pi.procurement_id = ?
     ORDER BY ar.received_date DESC, ar.created_at DESC`,
    [procurementId]
);

module.exports = {
    countPendingAssetReceipts,
    countReceivedToday,
    createAssetReceipt,
    getReceiptsForProcurement
};
