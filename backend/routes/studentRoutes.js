import express from 'express';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/auth.js';
import { profile, updateProfile } from '../controllers/supportController.js';

const router = express.Router();
router.use(protect, authorize('student'));
router.get('/profile', profile);
router.put('/profile', updateProfile);
export default router;
