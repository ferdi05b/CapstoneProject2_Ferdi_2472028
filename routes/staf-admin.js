const express = require('express');
const router = express.Router();
const stafAdminController = require('../controllers/stafAdminController');
const { authorize } = require('../middleware/auth');

router.get('/dashboard', authorize('staf_admin'), stafAdminController.dashboard);
router.get('/procurements', authorize('staf_admin'), stafAdminController.listProcurements);
router.get('/procurements/:id', authorize('staf_admin'), stafAdminController.viewProcurement);
router.post('/procurements/:procId/items/:itemId/receipt', authorize('staf_admin'), stafAdminController.recordAssetReceipt);
router.get('/inventory', authorize('staf_admin'), stafAdminController.listInventory);
router.post('/inventory/:id/update-label', authorize('staf_admin'), stafAdminController.updateItemLabel);

module.exports = router;
