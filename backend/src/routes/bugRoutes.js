import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateId } from '../middleware/validateId.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { addComment, createBug, deleteBug, getBug, listBugs, listComments, updateBug, updateStatus } from '../controllers/bugController.js';

const router = Router();
router.use(authenticate);
router.param('id', validateId);
router.get('/', asyncHandler(listBugs));
router.post('/', authorize('admin', 'developer', 'reporter'), asyncHandler(createBug));
router.get('/:id', asyncHandler(getBug));
router.put('/:id', asyncHandler(updateBug));
router.delete('/:id', authorize('admin'), asyncHandler(deleteBug));
router.put('/:id/status', asyncHandler(updateStatus));
router.put('/:id/assign', authorize('admin'), asyncHandler(updateBug));
router.get('/:id/comments', asyncHandler(listComments));
router.post('/:id/comments', asyncHandler(addComment));
export default router;
