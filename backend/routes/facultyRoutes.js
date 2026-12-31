import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { facultyOverview, listStudents } from '../controllers/supportController.js';

const router = express.Router();
router.use(protect, authorize('faculty'));
router.get('/overview', facultyOverview);
router.get('/students', listStudents);
export default router;
