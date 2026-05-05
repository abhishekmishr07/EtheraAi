import express from 'express';
import { getMyTasks, getProjectTasks, createTask, updateTask, deleteTask } from '../controllers/taskController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { requireTaskOwnership } from '../middleware/taskAccessMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/my', getMyTasks);
router.get('/project/:id', requireRole('admin'), getProjectTasks);
router.post('/', requireRole('admin'), createTask);

router.route('/:id')
  .patch(requireTaskOwnership, updateTask)
  .delete(requireRole('admin'), deleteTask);

export default router;
