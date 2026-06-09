const db = require('../config/database');

const getConnection = () => db.getConnection();

const countMaintenanceToday = () => db.query('SELECT COUNT(*) as total FROM maintenance_logs WHERE DATE(maintenance_date) = CURDATE()');

const getInventoryItemsForMaintenance = () => db.query('SELECT i.* FROM inventory_items i WHERE i.status = "aktif"');

const getInventoryItemById = (id) => db.query('SELECT * FROM inventory_items WHERE id = ?', [id]);

const createMaintenanceLog = (conn, data) => conn.query(
    `INSERT INTO maintenance_logs (inventory_item_id, maintenance_type, maintenance_date, maintenance_by, condition_before, condition_after, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [data.inventory_item_id, data.maintenance_type, data.maintenance_date || null, data.maintenance_by || null, data.condition_before || null, data.condition_after || null, data.notes || null]
);

const updateInventoryItemCondition = (conn, id, condition) => conn.query('UPDATE inventory_items SET item_condition = ? WHERE id = ?', [condition, id]);

const getMaintenanceHistoryByItemId = (id) => db.query('SELECT * FROM maintenance_logs WHERE inventory_item_id = ? ORDER BY maintenance_date DESC', [id]);

module.exports = {
    getConnection,
    countMaintenanceToday,
    getInventoryItemsForMaintenance,
    getInventoryItemById,
    createMaintenanceLog,
    updateInventoryItemCondition,
    getMaintenanceHistoryByItemId
};
