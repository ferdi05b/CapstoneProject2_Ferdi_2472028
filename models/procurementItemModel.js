const db = require('../config/database');

const insertProcurementItems = async (conn, procurementId, items) => {
    if (!items || items.length === 0) return [];
    const values = [];
    const placeholders = items.map(() => '(?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
    items.forEach(item => {
        values.push(procurementId);
        values.push(item.item_name || null);
        values.push(item.quantity || 0);
        values.push(item.unit_price || 0);
        values.push(item.item_type || 'inventory');
        values.push(item.purchase_link || null);
        values.push(item.replacement_for || null);
        values.push('pending');
    });
    return conn.query(
        `INSERT INTO procurement_items (procurement_id, item_name, quantity, unit_price, item_type, purchase_link, replacement_for, status) VALUES ${placeholders}`,
        values
    );
};

const getItemsByProcurementId = (procurementId) => db.query('SELECT * FROM procurement_items WHERE procurement_id = ?', [procurementId]);

const deleteProcurementItemById = (id) => db.query('DELETE FROM procurement_items WHERE id = ?', [id]);

const deleteProcurementItemsByProcurementId = (conn, procurementId) => conn.query('DELETE FROM procurement_items WHERE procurement_id = ?', [procurementId]);

const getProcurementItemById = (connOrId, maybeId) => {
    if (connOrId && typeof connOrId.query === 'function') {
        return connOrId.query('SELECT * FROM procurement_items WHERE id = ?', [maybeId]);
    }
    return db.query('SELECT * FROM procurement_items WHERE id = ?', [connOrId]);
};

const getApprovedItemsForProcurement = (procurementId) => db.query('SELECT * FROM procurement_items WHERE procurement_id = ? AND status = ?', [procurementId, 'approved']);

const updateProcurementItemStatus = (connOrId, idOrStatus, statusIfConn) => {
    if (connOrId && typeof connOrId.query === 'function') {
        return connOrId.query('UPDATE procurement_items SET status = ? WHERE id = ?', [statusIfConn, idOrStatus]);
    }
    // signature: updateProcurementItemStatus(id, status)
    return db.query('UPDATE procurement_items SET status = ? WHERE id = ?', [idOrStatus, statusIfConn]);
};

const updateProcurementItemStatusForProcurement = (conn, procurementId, itemId, status) => conn.query(
    'UPDATE procurement_items SET status = ? WHERE id = ? AND procurement_id = ?',
    [status, itemId, procurementId]
);

module.exports = {
    insertProcurementItems,
    getItemsByProcurementId,
    deleteProcurementItemById,
    deleteProcurementItemsByProcurementId,
    getProcurementItemById,
    getApprovedItemsForProcurement,
    updateProcurementItemStatus,
    updateProcurementItemStatusForProcurement
};
