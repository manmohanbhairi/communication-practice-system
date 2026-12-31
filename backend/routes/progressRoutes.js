import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { getProgress } from '../controllers/supportController.js';

const router = express.Router();
router.get('/', protect, authorize('student'), getProgress);
export default router;
