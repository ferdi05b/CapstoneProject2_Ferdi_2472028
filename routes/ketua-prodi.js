const express = require('express');
const router = express.Router();
const ketuaProdiController = require('../controllers/ketuaProdiController');
const { authorize } = require('../middleware/auth');

router.get('/dashboard', authorize('ketua_prodi'), ketuaProdiController.dashboard);
router.get('/procurements', authorize('ketua_prodi'), ketuaProdiController.listProcurements);
router.get('/procurements/:id', authorize('ketua_prodi'), ketuaProdiController.viewProcurement);
router.post('/procurements/:id/review-items', authorize('ketua_prodi'), ketuaProdiController.reviewItems);
router.post('/procurements/:id/finalize-review', authorize('ketua_prodi'), ketuaProdiController.finalizeReview);
router.post('/procurements/:id/lock', authorize('ketua_prodi'), ketuaProdiController.lockProcurement);
router.post('/procurements/:id/approve', authorize('ketua_prodi'), ketuaProdiController.approveProcurement);
router.post('/procurements/:id/reject', authorize('ketua_prodi'), ketuaProdiController.rejectProcurement);
router.post('/procurements/:id/finalize', authorize('ketua_prodi'), ketuaProdiController.finalizeProcurement);

module.exports = router;
