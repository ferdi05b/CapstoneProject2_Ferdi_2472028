const db = require('../config/database');

const getConnection = () => db.getConnection();

const countCriticalBhpStock = () => db.query('SELECT COUNT(*) as total FROM bhp_stock WHERE current_stock <= min_stock');

const getAllBhpStockWithStatus = () => db.query('SELECT bs.*, c.category_name AS category FROM bhp_stock bs LEFT JOIN bhp_categories c ON bs.category_id = c.id');

const getBhpStockById = (connOrId, maybeId) => {
    if (connOrId && typeof connOrId.query === 'function') return connOrId.query('SELECT * FROM bhp_stock WHERE id = ?', [maybeId]);
    return db.query('SELECT * FROM bhp_stock WHERE id = ?', [connOrId]);
};

const updateBhpStock = (conn, id, newStock) => conn.query('UPDATE bhp_stock SET current_stock = ? WHERE id = ?', [newStock, id]);

const createBhpUsageLog = (conn, data) => conn.query(
    `INSERT INTO bhp_usage_log (bhp_stock_id, quantity_used, used_for, used_by, notes, maintenance_log_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [data.bhp_stock_id, data.quantity_used, data.used_for || null, data.used_by || null, data.notes || null, data.maintenance_log_id || null]
);

const getAllBhpCategories = () => db.query('SELECT * FROM bhp_categories');

module.exports = {
    getConnection,
    countCriticalBhpStock,
    getAllBhpStockWithStatus,
    getBhpStockById,
    updateBhpStock,
    createBhpUsageLog,
    getAllBhpCategories
};
