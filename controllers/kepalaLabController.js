const procurementModel = require('../models/procurementModel');
const procurementItemModel = require('../models/procurementItemModel');
const roomModel = require('../models/roomModel');
const inventoryModel = require('../models/inventoryModel');
const dashboard = async (req, res) => {
    try {
        const [procurements] = await procurementModel.getProcurementsByCreator(req.session.user.id);

        const { room_id } = req.query;
        const selectedRoomId = room_id ? parseInt(room_id, 10) : null;

        const [rooms] = await roomModel.getAllRooms();

        let inventoryItems;
        if (selectedRoomId) {
            const [filtered] = await inventoryModel.getActiveInventoryItemsWithCategoryAndRoomByRoom(selectedRoomId);
            inventoryItems = filtered;
        } else {
            const [all] = await inventoryModel.getActiveInventoryItemsWithCategoryAndRoom();
            inventoryItems = all;
        }

        res.render('kepala-lab/dashboard', {
            title: 'Dashboard Kepala Lab',
            procurements,
            rooms,
            selectedRoomId,
            inventoryItems
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};

const listProcurements = async (req, res) => {
    try {
        const [procurements] = await procurementModel.getProcurementsByCreatorWithItemCount(req.session.user.id);
        res.render('kepala-lab/procurements', {
            title: 'Draf Pengadaan',
            procurements
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const createProcurementPage = async (req, res) => {
    try {
        const [rooms] = await roomModel.getAllRooms();
        const [inventoryItems] = await inventoryModel.getActiveInventoryItemsWithCategoryAndRoom();
        res.render('kepala-lab/procurement-form', {
            title: 'Buat Draf Pengadaan Baru',
            procurement: null,
            rooms,
            inventoryItems
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const createProcurement = async (req, res) => {
    const { year } = req.body;
    const conn = await procurementModel.getConnection();
    try {
        await conn.beginTransaction();

        const procurementCode = `PROC-${new Date().getFullYear()}-${Date.now()}`;
        const [result] = await procurementModel.createProcurementDraft(conn, procurementCode, year, req.session.user.id);

        const procurementId = result.insertId;
        const items = collectItemsFromForm(req.body);

        await procurementItemModel.insertProcurementItems(conn, procurementId, items);
        await conn.commit();

        res.redirect(`/kepala-lab/procurements/${procurementId}?msg=Draf pengadaan berhasil dibuat`);
    } catch (err) {
        await conn.rollback();
        res.status(400).render('error', { title: 'Error', message: err.message });
    } finally {
        conn.release();
    }
};

const collectItemsFromForm = (reqBody) => {
    const items = [];
    // Find all item_name fields to get all indices
    const indices = new Set();
    Object.keys(reqBody).forEach(key => {
        const match = key.match(/^item_name_(\d+)$/);
        if (match) {
            indices.add(parseInt(match[1]));
        }
    });
    
    // Collect items in order of indices
    Array.from(indices).sort((a, b) => a - b).forEach(i => {
        if (reqBody[`item_name_${i}`]) {
            items.push({
                item_name: reqBody[`item_name_${i}`],
                quantity: reqBody[`quantity_${i}`],
                unit_price: reqBody[`unit_price_${i}`],
                item_type: reqBody[`item_type_${i}`],
                purchase_link: reqBody[`purchase_link_${i}`],
                replacement_for: reqBody[`replacement_for_${i}`] || null
            });
        }
    });
    return items;
};

const editProcurementPage = async (req, res) => {
    try {
        const [procurements] = await procurementModel.getProcurementByIdAndCreator(req.params.id, req.session.user.id);
        if (procurements.length === 0) {
            return res.status(404).render('error', { title: 'Error', message: 'Draf pengadaan tidak ditemukan' });
        }
        const procurement = procurements[0];
        if (procurement.status !== 'draft') {
            return res.status(403).render('error', { title: 'Error', message: 'Hanya draft yang dapat diubah' });
        }
        const [rooms] = await roomModel.getAllRooms();
        const [inventoryItems] = await inventoryModel.getActiveInventoryItemsWithCategoryAndRoom();
        const [items] = await procurementItemModel.getItemsByProcurementId(req.params.id);
        res.render('kepala-lab/procurement-form', {
            title: 'Edit Draf Pengadaan',
            procurement,
            items,
            rooms,
            inventoryItems,
            isEdit: true
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const editProcurement = async (req, res) => {
    const { year } = req.body;
    const conn = await procurementModel.getConnection();
    try {
        await conn.beginTransaction();

        const [procurements] = await procurementModel.getProcurementByIdAndCreator(req.params.id, req.session.user.id);
        if (procurements.length === 0) {
            return res.status(404).json({ success: false, message: 'Draf tidak ditemukan' });
        }
        if (procurements[0].status !== 'draft') {
            return res.status(403).json({ success: false, message: 'Hanya draft yang dapat diubah' });
        }

        await procurementModel.updateProcurementStatus(req.params.id, 'draft');
        await procurementItemModel.deleteProcurementItemsByProcurementId(conn, req.params.id);

        const items = collectItemsFromForm(req.body);

        await procurementItemModel.insertProcurementItems(conn, req.params.id, items);
        await conn.commit();

        res.redirect(`/kepala-lab/procurements/${req.params.id}?msg=Draf pengadaan berhasil diubah`);
    } catch (err) {
        await conn.rollback();
        res.status(400).render('error', { title: 'Error', message: err.message });
    } finally {
        conn.release();
    }
};
const viewProcurement = async (req, res) => {
    try {
        const [procurements] = await procurementModel.getProcurementByIdAndCreator(req.params.id, req.session.user.id);
        if (procurements.length === 0) {
            return res.status(404).render('error', { title: 'Error', message: 'Draf pengadaan tidak ditemukan' });
        }

        const procurement = procurements[0];
        const isEditable = procurement.status === 'draft';
        const [items] = await procurementItemModel.getItemsByProcurementId(req.params.id);

        res.render('kepala-lab/procurement-detail', {
            title: 'Detail Draf Pengadaan',
            procurement,
            items,
            isEditable
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const submitProcurement = async (req, res) => {
    try {
        const [procurements] = await procurementModel.getProcurementByIdAndCreator(req.params.id, req.session.user.id);
        if (procurements.length === 0) {
            return res.status(404).json({ success: false, message: 'Draf tidak ditemukan' });
        }
        if (procurements[0].status !== 'draft') {
            return res.status(403).json({ success: false, message: 'Hanya draft yang dapat dikirim untuk review' });
        }

        const [items] = await procurementItemModel.getItemsByProcurementId(req.params.id);
        if (items.length === 0) {
            return res.status(400).json({ success: false, message: 'Tambahkan minimal 1 item sebelum mengirim draft' });
        }

        await procurementModel.updateProcurementStatus(req.params.id, 'submitted');
        res.json({ success: true, message: 'Draf berhasil dikirim ke Ketua Program Studi untuk review' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
const deleteProcurementItem = async (req, res) => {
    try {
        const [procurements] = await procurementModel.getProcurementByIdAndCreator(req.params.procId, req.session.user.id);
        if (procurements.length === 0 || procurements[0].status !== 'draft') {
            return res.status(403).json({ success: false, message: 'Draf tidak dapat diubah' });
        }

        await procurementItemModel.deleteProcurementItemById(req.params.itemId);
        res.json({ success: true, message: 'Item berhasil dihapus' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

module.exports = {
    dashboard,
    listProcurements,
    createProcurementPage,
    createProcurement,
    editProcurementPage,
    editProcurement,
    viewProcurement,
    submitProcurement,
    deleteProcurementItem
};
