import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { createActivity, deleteActivity, listActivities, updateActivity } from '../controllers/activityController.js';

const router = express.Router();
router.get('/', protect, listActivities);
router.post('/', protect, authorize('faculty'), createActivity);
router.put('/:id', protect, authorize('faculty'), updateActivity);
router.delete('/:id', protect, authorize('faculty'), deleteActivity);
export default router;
