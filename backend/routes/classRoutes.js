import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { createClass, endClass, getClass, listClasses, startClass } from '../controllers/onlineClassController.js';

const router = express.Router();
router.use(protect, authorize('student', 'faculty'));
router.get('/', listClasses);
router.post('/', authorize('faculty'), createClass);
router.get('/:id', getClass);
router.patch('/:id/start', authorize('faculty'), startClass);
router.patch('/:id/end', authorize('faculty'), endClass);
export default router;
