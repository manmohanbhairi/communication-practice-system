import express from 'express';
import { login, me, register, registerFaculty } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.post('/register', register);
router.post('/register/faculty', registerFaculty);
router.post('/login', login);
router.get('/me', protect, me);
export default router;
