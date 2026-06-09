const bhpModel = require('../models/bhpModel');
const inventoryModel = require('../models/inventoryModel');
const maintenanceModel = require('../models/maintenanceModel');
const dashboard = async (req, res) => {
    try {
        const [bhpLow] = await bhpModel.countCriticalBhpStock();
        const [maintenance] = await maintenanceModel.countMaintenanceToday();
        const [inventory] = await inventoryModel.countActiveInventoryItems();

        res.render('staf-lab/dashboard', {
            title: 'Dashboard Staf Laboratorium',
            stats: {
                bhpLow: bhpLow.total,
                maintenance: maintenance.total,
                inventory: inventory.total
            }
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const listBhp = async (req, res) => {
    try {
        const [items] = await bhpModel.getAllBhpStockWithStatus();
        res.render('staf-lab/bhp', {
            title: 'Manajemen Stok BHP',
            items
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const updateBhpStock = async (req, res) => {
    const { quantity_change, used_for, notes } = req.body;
    const conn = await bhpModel.getConnection();

    try {
        await conn.beginTransaction();

        const [items] = await bhpModel.getBhpStockById(conn, req.params.id);
        if (items.length === 0) {
            return res.status(404).json({ success: false, message: 'BHP tidak ditemukan' });
        }

        const newStock = items[0].current_stock + parseInt(quantity_change, 10);
        if (newStock < 0) {
            return res.status(400).json({ success: false, message: 'Stok tidak dapat negatif' });
        }

        await bhpModel.updateBhpStock(conn, req.params.id, newStock);

        if (parseInt(quantity_change, 10) < 0) {
            await bhpModel.createBhpUsageLog(conn, {
                bhp_stock_id: req.params.id,
                quantity_used: Math.abs(parseInt(quantity_change, 10)),
                used_for,
                used_by: req.session.user.id,
                notes
            });
        }

        await conn.commit();
        res.json({ success: true, message: 'Stok BHP berhasil diperbarui', new_stock: newStock });
    } catch (err) {
        await conn.rollback();
        res.status(500).json({ success: false, message: err.message });
    } finally {
        conn.release();
    }
};
const listMaintenance = async (req, res) => {
    try {
        const [items] = await maintenanceModel.getInventoryItemsForMaintenance();
        res.render('staf-lab/maintenance', {
            title: 'Log Maintenance',
            items
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const addMaintenancePage = async (req, res) => {
    try {
        const [items] = await maintenanceModel.getInventoryItemById(req.params.id);
        if (items.length === 0) {
            return res.status(404).render('error', { title: 'Error', message: 'Item tidak ditemukan' });
        }

        const [bhp] = await bhpModel.getAllBhpCategories();
        res.render('staf-lab/maintenance-form', {
            title: 'Tambah Log Maintenance',
            item: items[0],
            bhp_list: bhp
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};
const saveMaintenance = async (req, res) => {
    const {
        maintenance_type,
        maintenance_date,
        condition_before,
        condition_after,
        bhp_used,
        bhp_quantity,
        notes
    } = req.body;
    const conn = await maintenanceModel.getConnection();

    try {
        await conn.beginTransaction();

        const [result] = await maintenanceModel.createMaintenanceLog(conn, {
            inventory_item_id: req.params.id,
            maintenance_type,
            maintenance_date,
            maintenance_by: req.session.user.id,
            condition_before,
            condition_after,
            notes
        });

        await maintenanceModel.updateInventoryItemCondition(conn, req.params.id, condition_after);

        if (bhp_used && bhp_quantity) {
            const [bhpItems] = await bhpModel.getBhpStockById(conn, bhp_used);
            if (bhpItems.length > 0) {
                const newStock = bhpItems[0].current_stock - parseInt(bhp_quantity, 10);
                if (newStock < 0) {
                    throw new Error('Stok BHP tidak cukup');
                }
                await bhpModel.updateBhpStock(conn, bhp_used, newStock);
                await bhpModel.createBhpUsageLog(conn, {
                    bhp_stock_id: bhp_used,
                    quantity_used: bhp_quantity,
                    used_for: `Maintenance untuk ${req.params.id}`,
                    maintenance_log_id: result.insertId,
                    used_by: req.session.user.id
                });
            }
        }

        await conn.commit();
        res.redirect('/staf-lab/maintenance?msg=Log maintenance berhasil disimpan');
    } catch (err) {
        await conn.rollback();
        res.status(400).render('error', { title: 'Error', message: err.message });
    } finally {
        conn.release();
    }
};
const viewMaintenanceHistory = async (req, res) => {
    try {
        const [items] = await maintenanceModel.getInventoryItemById(req.params.id);
        if (items.length === 0) {
            return res.status(404).render('error', { title: 'Error', message: 'Item tidak ditemukan' });
        }

        const [logs] = await maintenanceModel.getMaintenanceHistoryByItemId(req.params.id);
        res.render('staf-lab/maintenance-history', {
            title: 'Riwayat Maintenance',
            item: items[0],
            logs
        });
    } catch (err) {
        res.status(500).render('error', { title: 'Error', message: err.message });
    }
};

module.exports = {
    dashboard,
    listBhp,
    updateBhpStock,
    listMaintenance,
    addMaintenancePage,
    saveMaintenance,
    viewMaintenanceHistory
};
