const express = require('express');
const router = express.Router();
const kepalaLabController = require('../controllers/kepalaLabController');
const { authorize } = require('../middleware/auth');

router.get('/dashboard', authorize('kepala_lab'), kepalaLabController.dashboard);
router.get('/procurements', authorize('kepala_lab'), kepalaLabController.listProcurements);
router.get('/procurements/create', authorize('kepala_lab'), kepalaLabController.createProcurementPage);
router.post('/procurements/create', authorize('kepala_lab'), kepalaLabController.createProcurement);
router.get('/procurements/:id', authorize('kepala_lab'), kepalaLabController.viewProcurement);
router.get('/procurements/:id/edit', authorize('kepala_lab'), kepalaLabController.editProcurementPage);
router.post('/procurements/:id/edit', authorize('kepala_lab'), kepalaLabController.editProcurement);
router.post('/procurements/:id/submit', authorize('kepala_lab'), kepalaLabController.submitProcurement);
router.post('/procurements/:procId/items/:itemId/delete', authorize('kepala_lab'), kepalaLabController.deleteProcurementItem);

module.exports = router;
