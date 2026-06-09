const express = require('express');
const router = express.Router();
const stafLabController = require('../controllers/stafLabController');
const { authorize } = require('../middleware/auth');

router.get('/dashboard', authorize('staf_lab'), stafLabController.dashboard);
router.get('/bhp', authorize('staf_lab'), stafLabController.listBhp);
router.post('/bhp/:id/update-stock', authorize('staf_lab'), stafLabController.updateBhpStock);
router.get('/maintenance', authorize('staf_lab'), stafLabController.listMaintenance);
router.get('/maintenance/:id/add', authorize('staf_lab'), stafLabController.addMaintenancePage);
router.post('/maintenance/:id/add', authorize('staf_lab'), stafLabController.saveMaintenance);
router.get('/maintenance/:id/history', authorize('staf_lab'), stafLabController.viewMaintenanceHistory);

module.exports = router;
