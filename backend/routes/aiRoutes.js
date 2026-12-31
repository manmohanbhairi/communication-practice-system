import express from 'express';
import rateLimit from 'express-rate-limit';
import { protect, authorize } from '../middleware/auth.js';
import { speakingFeedback, groupDiscussion, presentationFeedback, mockInterview } from '../controllers/aiController.js';

const router = express.Router();
router.use(protect, authorize('student'));
router.use(rateLimit({ windowMs: 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false }));
router.post('/speaking-feedback', speakingFeedback);
router.post('/group-discussion', groupDiscussion);
router.post('/presentation-feedback', presentationFeedback);
router.post('/mock-interview', mockInterview);
export default router;
