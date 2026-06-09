const procurementModel = require('../models/procurementModel');
const procurementItemModel = require('../models/procurementItemModel');
const inventoryModel = require('../models/inventoryModel');
const assetModel = require('../models/assetModel');

const buildQrCodeData = (itemCode, labelCode) => labelCode || itemCode;

const dashboard = async (req, res) => {
    try {
        const [pendingAssets] = await assetModel.countPendingAssetReceipts();
        const [receivedToday] = await assetModel.countReceivedToday();
        const [inventory] = await inventoryModel.countActiveInventoryItems();

        res.render('staf-admin/dashboard', {
            title: 'Dashboard Staf Administrasi',
            stats: {
                pending: pendingAssets.total,
                received: receivedToday.total,
                inventory: inventory.total
            }
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const listProcurements = async (req, res) => {
    try {
        const [procurements] = await procurementModel.getApprovedOrFinalizedProcurements();
        res.render('staf-admin/procurements', {
            title: 'Draf Pengadaan yang Disetujui',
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

        if (!['approved', 'finalized'].includes(procurements[0].status)) {
            return res.status(403).render('error', { title: 'Error', message: 'Draf pengadaan belum disetujui atau difinalisasi' });
        }

        let [items] = await procurementItemModel.getApprovedItemsForProcurement(req.params.id);
        const [rooms] = await inventoryModel.getAllRooms();
        const [receipts] = await assetModel.getReceiptsForProcurement(req.params.id);

        // Hitung progres penerimaan barang untuk setiap item (mendukung kedatangan tidak bersamaan)
        const conn = await procurementModel.getConnection();
        try {
            for (let item of items) {
                const [receipts] = await conn.query(
                    'SELECT SUM(received_quantity) as total FROM asset_received WHERE procurement_item_id = ?',
                    [item.id]
                );
                item.received_total = receipts[0].total || 0;
                item.is_fully_received = item.received_total >= item.quantity;
            }
        } finally {
            conn.release();
        }

        res.render('staf-admin/asset-receipt', {
            title: 'Input Penerimaan Aset',
            procurement: procurements[0],
            items,
            rooms,
            receipts
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const recordAssetReceipt = async (req, res) => {
    const { received_quantity, received_date, room_id, label_code, photo_url, notes } = req.body;
    const conn = await procurementModel.getConnection();

    try {
        await conn.beginTransaction();

        const quantity = parseInt(received_quantity, 10);
        if (!Number.isInteger(quantity) || quantity <= 0) {
            await conn.rollback();
            return res.status(400).json({ success: false, message: 'Jumlah diterima harus lebih dari 0' });
        }

        if (!received_date) {
            await conn.rollback();
            return res.status(400).json({ success: false, message: 'Tanggal penerimaan wajib diisi' });
        }

        if (!room_id) {
            await conn.rollback();
            return res.status(400).json({ success: false, message: 'Lokasi ruangan wajib dipilih' });
        }

        const [procurements] = await procurementModel.getProcurementById(req.params.procId);
        if (procurements.length === 0 || !['approved', 'finalized'].includes(procurements[0].status)) {
            await conn.rollback();
            return res.status(403).json({ success: false, message: 'Draf pengadaan belum siap diterima oleh staf administrasi' });
        }

        const [items] = await procurementItemModel.getProcurementItemById(conn, req.params.itemId);
        if (items.length === 0 || items[0].procurement_id !== parseInt(req.params.procId, 10)) {
            await conn.rollback();
            return res.status(404).json({ success: false, message: 'Item tidak ditemukan' });
        }

        const item = items[0];
        if (item.status !== 'approved') {
            await conn.rollback();
            return res.status(403).json({ success: false, message: 'Hanya item yang disetujui yang dapat diterima' });
        }

        // Validasi: Pastikan jumlah yang diterima tidak melebihi sisa pesanan yang belum datang
        const [prevReceipts] = await conn.query(
            'SELECT SUM(received_quantity) as total FROM asset_received WHERE procurement_item_id = ?',
            [req.params.itemId]
        );
        const alreadyReceived = prevReceipts[0].total || 0;
        const remainingNeeded = item.quantity - alreadyReceived;

        if (quantity > remainingNeeded) {
            await conn.rollback();
            return res.status(400).json({ success: false, message: `Jumlah diterima (${quantity}) melebihi sisa pesanan (${remainingNeeded})` });
        }

        let inventoryItemId = null;

        if (item.item_type === 'inventory') {
            const itemCode = `INV-${Date.now()}`;
            const [existingItems] = await inventoryModel.findInventoryItemByNameAndRoom(conn, item.item_name, room_id);
            if (existingItems.length === 0) {
                const qrCode = buildQrCodeData(itemCode, label_code);
                const [invResult] = await inventoryModel.createInventoryItem(conn, {
                    item_code: itemCode,
                    item_name: item.item_name,
                    category_id: 1,
                    room_id,
                    quantity,
                    unit_price: item.unit_price,
                    purchase_date: received_date,
                    status: 'aktif',
                    label_code,
                    qr_code: qrCode,
                    photo_url,
                    notes
                });
                if (invResult.insertId) {
                    inventoryItemId = invResult.insertId;
                }
            } else {
                inventoryItemId = existingItems[0].id;
                const qrCode = buildQrCodeData(existingItems[0].item_code, label_code || existingItems[0].label_code);
                await inventoryModel.updateInventoryItemQuantity(conn, inventoryItemId, quantity);
                await inventoryModel.updateInventoryItemMeta(conn, inventoryItemId, { label_code, qr_code: qrCode, photo_url, notes });
            }
        }

        const receiptQrCode = label_code || `PI-${req.params.itemId}`;

        await assetModel.createAssetReceipt(conn, {
            procurement_item_id: req.params.itemId,
            inventory_item_id: inventoryItemId,
            received_quantity: quantity,
            received_date,
            received_by: req.session.user.id,
            label_code,
            qr_code_generated: receiptQrCode ? 1 : 0,
            photo_url,
            notes
        });

        await conn.commit();
        res.json({ success: true, message: 'Penerimaan aset berhasil dicatat' });
    } catch (err) {
        await conn.rollback();
        res.status(500).json({ success: false, message: err.message });
    } finally {
        conn.release();
    }
};
const listInventory = async (req, res) => {
    try {
        const [items] = await inventoryModel.getInventoryItemsWithDetails();
        res.render('staf-admin/inventory', {
            title: 'Manajemen Inventaris',
            items
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const updateItemLabel = async (req, res) => {
    const { label_code, photo_url } = req.body;
    try {
        const [items] = await inventoryModel.getInventoryItemById(req.params.id);
        if (items.length === 0) {
            return res.status(404).json({ success: false, message: 'Item inventaris tidak ditemukan' });
        }

        const qr_code = buildQrCodeData(items[0].item_code, label_code || items[0].label_code);
        await inventoryModel.updateInventoryItemLabel(req.params.id, label_code, qr_code, photo_url);
        res.json({ success: true, message: 'Label dan QR Code berhasil diperbarui' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

module.exports = {
    dashboard,
    listProcurements,
    viewProcurement,
    recordAssetReceipt,
    listInventory,
    updateItemLabel
};
