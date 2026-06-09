const db = require('../config/database');
const getConnection = () => db.getConnection();
const countProcurements = () => db.query('SELECT COUNT(*) as total FROM procurements');
const getProcurementsByCreator = (userId) => db.query(
    `SELECT p.*, u.nama_lengkap 
    FROM procurements p 
    JOIN users u ON p.created_by = u.id
    WHERE p.created_by = ?
    ORDER BY p.created_at DESC`,
    [userId]
);
const getProcurementsByCreatorWithItemCount = (userId) => db.query(
    `SELECT p.*, u.nama_lengkap, COUNT(pi.id) as item_count
    FROM procurements p 
    JOIN users u ON p.created_by = u.id
    LEFT JOIN procurement_items pi ON p.id = pi.procurement_id
    WHERE p.created_by = ?
    GROUP BY p.id
    ORDER BY p.created_at DESC`,
    [userId]
);
const createProcurementDraft = (conn, code, year, created_by) => conn.query(
    'INSERT INTO procurements (procurement_code, year, created_by, status) VALUES (?, ?, ?, ?)',
    [code, year, created_by, 'draft']
);
const getProcurementByIdAndCreator = (id, userId) => db.query(
    `SELECT p.*, u.nama_lengkap 
    FROM procurements p 
    JOIN users u ON p.created_by = u.id
    WHERE p.id = ? AND p.created_by = ?`,
    [id, userId]
);
const getProcurementById = (id) => db.query(
    `SELECT p.*, u.nama_lengkap 
    FROM procurements p 
    JOIN users u ON p.created_by = u.id
    WHERE p.id = ?`,
    [id]
);
const updateProcurementStatus = (id, status) => db.query(
    'UPDATE procurements SET status = ? WHERE id = ?',
    [status, id]
);
const getProcurementsForReview = () => db.query(
    `SELECT p.*, u.nama_lengkap, COUNT(pi.id) as item_count
    FROM procurements p 
    JOIN users u ON p.created_by = u.id
    LEFT JOIN procurement_items pi ON p.id = pi.procurement_id
    WHERE p.status IN ('submitted', 'reviewed', 'approved', 'finalized', 'rejected')
    GROUP BY p.id
    ORDER BY 
        CASE 
            WHEN p.status = 'submitted' THEN 1
            WHEN p.status = 'reviewed' THEN 2
            WHEN p.status = 'approved' THEN 3
            WHEN p.status = 'finalized' THEN 4
            WHEN p.status = 'rejected' THEN 5
        END ASC,
        p.created_at DESC`
);
const markProcurementReviewed = (conn, id, userId) => conn.query(
    'UPDATE procurements SET status = ?, reviewed_by = ?, review_date = NOW() WHERE id = ?',
    ['reviewed', userId, id]
);
const approveProcurement = (id) => db.query(
    'UPDATE procurements SET status = ? WHERE id = ?',
    ['approved', id]
);
const rejectProcurement = (id, reason) => db.query(
    'UPDATE procurements SET status = ?, notes = ? WHERE id = ?',
    ['rejected', reason, id]
);
const getProcurementByIdAndStatus = (id, status) => db.query(
    'SELECT * FROM procurements WHERE id = ? AND status = ?',
    [id, status]
);
const finalizeProcurement = (id, userId) => db.query(
    'UPDATE procurements SET status = ?, finalized_by = ?, finalization_date = NOW() WHERE id = ?',
    ['finalized', userId, id]
);
const getApprovedOrFinalizedProcurements = () => db.query(
    `SELECT p.*, u.nama_lengkap, COUNT(pi.id) as item_count
    FROM procurements p 
    JOIN users u ON p.created_by = u.id
    LEFT JOIN procurement_items pi ON p.id = pi.procurement_id AND pi.status = 'approved'
    WHERE p.status IN ('approved', 'finalized')
    GROUP BY p.id
    ORDER BY p.finalization_date DESC, p.created_at DESC`
);

module.exports = {
    getConnection,
    countProcurements,
    getProcurementsByCreator,
    getProcurementsByCreatorWithItemCount,
    createProcurementDraft,
    getProcurementByIdAndCreator,
    getProcurementById,
    updateProcurementStatus,
    getProcurementsForReview,
    markProcurementReviewed,
    approveProcurement,
    rejectProcurement,
    getProcurementByIdAndStatus,
    finalizeProcurement,
    getApprovedOrFinalizedProcurements
};
