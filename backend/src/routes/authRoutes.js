import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { login, register, currentUser, updateProfile } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many login attempts. Try again later.' } });
router.post('/login', loginLimit, asyncHandler(login));
router.post('/register', loginLimit, asyncHandler(register));
router.get('/me', authenticate, asyncHandler(currentUser));
router.put('/profile', authenticate, asyncHandler(updateProfile));
export default router;
