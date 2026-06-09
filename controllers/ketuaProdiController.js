const procurementModel = require('../models/procurementModel');
const procurementItemModel = require('../models/procurementItemModel');

const normalizeArray = (value) => {
    if (Array.isArray(value)) return value;
    if (value === undefined || value === null) return [];
    return [value];
};

const wantsJson = (req) => req.is('application/json');

const reviewRedirect = (req, type, message) => {
    const queryKey = type === 'error' ? 'error' : 'msg';
    return `/ketua-prodi/procurements/${req.params.id}?${queryKey}=${encodeURIComponent(message)}`;
};

const dashboard = async (req, res) => {
    try {
        const [procurements] = await procurementModel.getProcurementsForReview();
        res.render('ketua-prodi/dashboard', {
            title: 'Dashboard Ketua Program Studi',
            procurements
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const listProcurements = async (req, res) => {
    try {
        const [procurements] = await procurementModel.getProcurementsForReview();
        res.render('ketua-prodi/procurements', {
            title: 'Review Draf Pengadaan',
            procurements
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const viewProcurement = async (req, res) => {
    try {
        const [procurements] = await procurementModel.getProcurementById(req.params.id);
        if (procurements.length === 0) {
            return res.status(404).render('error', { title: 'Error', message: 'Draf pengadaan tidak ditemukan' });
        }

        const [items] = await procurementItemModel.getItemsByProcurementId(req.params.id);
        const canReview = procurements[0].status === 'submitted' || procurements[0].status === 'reviewed';
        const canFinalize = (procurements[0].status === 'reviewed' || procurements[0].status === 'approved') && items.length > 0 && items.every(item => item.status !== 'pending');

        res.render('ketua-prodi/procurement-review', {
            title: 'Review Draf Pengadaan',
            procurement: procurements[0],
            items,
            canReview,
            canFinalize,
            message: req.query.msg || null,
            error: req.query.error || null
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const reviewItems = async (req, res) => {
    const conn = await procurementModel.getConnection();
    try {
        await conn.beginTransaction();

        const itemIds = normalizeArray(req.body.items);
        const itemStatuses = normalizeArray(req.body.status);
        const [procurements] = await procurementModel.getProcurementById(req.params.id);
        if (procurements.length === 0 || !['submitted', 'reviewed'].includes(procurements[0].status)) {
            await conn.rollback();
            if (!wantsJson(req)) return res.redirect(reviewRedirect(req, 'error', 'Draf tidak dapat direview'));
            return res.status(403).json({ success: false, message: 'Draf tidak dapat direview' });
        }

        if (itemIds.length === 0) {
            await conn.rollback();
            if (!wantsJson(req)) return res.redirect(reviewRedirect(req, 'error', 'Tidak ada item untuk direview'));
            return res.status(400).json({ success: false, message: 'Tidak ada item untuk direview' });
        }

        if (itemStatuses.length !== itemIds.length) {
            await conn.rollback();
            if (!wantsJson(req)) return res.redirect(reviewRedirect(req, 'error', 'Data status barang tidak lengkap'));
            return res.status(400).json({ success: false, message: 'Data status barang tidak lengkap' });
        }

        const allowedStatuses = ['pending', 'approved', 'rejected'];
        for (let i = 0; i < itemIds.length; i++) {
            const status = allowedStatuses.includes(itemStatuses[i]) ? itemStatuses[i] : 'pending';
            const [result] = await procurementItemModel.updateProcurementItemStatusForProcurement(conn, req.params.id, itemIds[i], status);
            if (result.affectedRows === 0) {
                await conn.rollback();
                if (!wantsJson(req)) return res.redirect(reviewRedirect(req, 'error', 'Ada barang yang tidak valid untuk draf ini'));
                return res.status(400).json({ success: false, message: 'Ada barang yang tidak valid untuk draf ini' });
            }
        }

        await procurementModel.markProcurementReviewed(conn, req.params.id, req.session.user.id);
        await conn.commit();
        if (!wantsJson(req)) return res.redirect(reviewRedirect(req, 'success', 'Status barang berhasil disimpan'));
        res.json({ success: true, message: 'Review berhasil disimpan' });
    } catch (err) {
        await conn.rollback();
        if (!wantsJson(req)) return res.redirect(reviewRedirect(req, 'error', err.message));
        res.status(500).json({ success: false, message: err.message });
    } finally {
        conn.release();
    }
};
const finalizeReview = async (req, res) => {
    const conn = await procurementModel.getConnection();
    try {
        await conn.beginTransaction();

        const itemIds = normalizeArray(req.body.items);
        const itemStatuses = normalizeArray(req.body.status);
        const [procurements] = await procurementModel.getProcurementById(req.params.id);

        if (procurements.length === 0) {
            await conn.rollback();
            return res.redirect(reviewRedirect(req, 'error', 'Draf tidak ditemukan'));
        }

        if (!['submitted', 'reviewed', 'approved'].includes(procurements[0].status)) {
            await conn.rollback();
            return res.redirect(reviewRedirect(req, 'error', 'Draf tidak dapat difinalisasi'));
        }

        if (['submitted', 'reviewed'].includes(procurements[0].status)) {
            if (itemIds.length === 0) {
                await conn.rollback();
                return res.redirect(reviewRedirect(req, 'error', 'Tidak ada item untuk difinalisasi'));
            }

            if (itemStatuses.length !== itemIds.length) {
                await conn.rollback();
                return res.redirect(reviewRedirect(req, 'error', 'Data status barang tidak lengkap'));
            }

            if (itemStatuses.includes('pending')) {
                await conn.rollback();
                return res.redirect(reviewRedirect(req, 'error', 'Semua barang harus dipilih Disetujui atau Ditolak sebelum finalisasi'));
            }

            const allowedStatuses = ['approved', 'rejected'];
            for (let i = 0; i < itemIds.length; i++) {
                const status = allowedStatuses.includes(itemStatuses[i]) ? itemStatuses[i] : null;
                if (!status) {
                    await conn.rollback();
                    return res.redirect(reviewRedirect(req, 'error', 'Status barang tidak valid'));
                }

                const [result] = await procurementItemModel.updateProcurementItemStatusForProcurement(conn, req.params.id, itemIds[i], status);
                if (result.affectedRows === 0) {
                    await conn.rollback();
                    return res.redirect(reviewRedirect(req, 'error', 'Ada barang yang tidak valid untuk draf ini'));
                }
            }
        }

        const [items] = await conn.query('SELECT * FROM procurement_items WHERE procurement_id = ?', [req.params.id]);
        if (items.length === 0 || items.some(item => item.status === 'pending')) {
            await conn.rollback();
            return res.redirect(reviewRedirect(req, 'error', 'Semua item harus disetujui atau ditolak sebelum finalisasi'));
        }

        await conn.query(
            'UPDATE procurements SET status = ?, reviewed_by = COALESCE(reviewed_by, ?), review_date = COALESCE(review_date, NOW()), finalized_by = ?, finalization_date = NOW() WHERE id = ?',
            ['finalized', req.session.user.id, req.session.user.id, req.params.id]
        );

        await conn.commit();
        res.redirect(reviewRedirect(req, 'success', 'Draf pengadaan berhasil difinalisasi'));
    } catch (err) {
        await conn.rollback();
        res.redirect(reviewRedirect(req, 'error', err.message));
    } finally {
        conn.release();
    }
};
const approveProcurement = async (req, res) => {
    try {
        const [procurements] = await procurementModel.getProcurementById(req.params.id);
        if (procurements.length === 0 || procurements[0].status !== 'reviewed') {
            return res.status(403).json({ success: false, message: 'Draf tidak dapat disetujui' });
        }

        await procurementModel.approveProcurement(req.params.id);
        res.json({ success: true, message: 'Draf pengadaan berhasil disetujui' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
const rejectProcurement = async (req, res) => {
    const { reason } = req.body;
    try {
        const [procurements] = await procurementModel.getProcurementById(req.params.id);
        if (procurements.length === 0) {
            return res.status(404).json({ success: false, message: 'Draf tidak ditemukan' });
        }

        await procurementModel.rejectProcurement(req.params.id, reason || procurements[0].notes);
        res.json({ success: true, message: 'Draf pengadaan ditolak' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
const finalizeProcurement = async (req, res) => {
    try {
        const [procurements] = await procurementModel.getProcurementById(req.params.id);
        
        if (procurements.length === 0) {
            return res.status(404).json({ success: false, message: 'Draf tidak ditemukan' });
        }
        if (!['reviewed', 'approved'].includes(procurements[0].status)) {
            return res.status(403).json({ success: false, message: 'Draf tidak dapat difinalisasi' });
        }

        const [items] = await procurementItemModel.getItemsByProcurementId(req.params.id);
        if (items.length === 0 || items.some(item => item.status === 'pending')) {
            return res.status(400).json({ success: false, message: 'Semua item harus disetujui atau ditolak sebelum finalisasi' });
        }

        await procurementModel.finalizeProcurement(req.params.id, req.session.user.id);
        res.json({ success: true, message: 'Draf pengadaan berhasil difinalisasi' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
const lockProcurement = async (req, res) => {
    try {
        const [procurements] = await procurementModel.getProcurementById(req.params.id);
        if (procurements.length === 0) {
            return res.status(404).json({ success: false, message: 'Draf tidak ditemukan' });
        }

        await procurementModel.updateProcurementStatus(req.params.id, 'locked');
        res.json({ success: true, message: 'Draf berhasil dikunci' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

module.exports = {
    dashboard,
    listProcurements,
    viewProcurement,
    reviewItems,
    finalizeReview,
    approveProcurement,
    rejectProcurement,
    finalizeProcurement,
    lockProcurement
};
