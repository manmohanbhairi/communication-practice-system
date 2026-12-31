import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { createPractice, getPractice, history } from '../controllers/practiceController.js';

const router = express.Router();
router.use(protect, authorize('student'));
router.post('/', createPractice);
router.get('/history', history);
router.get('/:id', getPractice);
export default router;
