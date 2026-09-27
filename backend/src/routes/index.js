import { Router } from 'express';
import { getDashboard } from '../controllers/dashboardController.js';
import { systemInfo } from '../controllers/systemController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validateId } from '../middleware/validateId.js';
import authRoutes from './authRoutes.js';
import bugRoutes from './bugRoutes.js';
import { createUser, deleteUser, getUser, listUserOptions, listUsers, updateUser } from '../controllers/userController.js';
import { pool } from '../config/db.js';

const router = Router();
router.use('/auth', authRoutes);
router.get('/health', asyncHandler(async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
}));
router.use('/bugs', bugRoutes);
router.get('/dashboard', authenticate, asyncHandler(getDashboard));
router.get('/system', authenticate, authorize('admin'), asyncHandler(systemInfo));
router.get('/users/options', authenticate, asyncHandler(listUserOptions));
router.param('id', validateId);
router.get('/users', authenticate, authorize('admin'), asyncHandler(listUsers));
router.get('/users/:id', authenticate, authorize('admin'), asyncHandler(getUser));
router.post('/users', authenticate, authorize('admin'), asyncHandler(createUser));
router.put('/users/:id', authenticate, authorize('admin'), asyncHandler(updateUser));
router.delete('/users/:id', authenticate, authorize('admin'), asyncHandler(deleteUser));
export default router;
