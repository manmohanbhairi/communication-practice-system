import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { getFeedback, listFeedback } from '../controllers/supportController.js';

const router = express.Router();
router.use(protect, authorize('student'));
router.get('/', listFeedback);
router.get('/:id', getFeedback);
export default router;
