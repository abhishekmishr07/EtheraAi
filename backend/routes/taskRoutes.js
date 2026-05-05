const { Router } = require('express');
const { body, param, query } = require('express-validator');
const { authMiddleware } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const { listTasks, listMyTasks, listProjectTasks, createTask, updateTask, deleteTask } = require('../controllers/taskController');

const router = Router();

router.use(authMiddleware);

router.get('/', [query('projectId').optional().isMongoId().withMessage('Invalid project id')], listTasks);
router.get('/my', listMyTasks);
router.get('/project/:id', requireRole('admin'), [param('id').isMongoId().withMessage('Invalid project id')], listProjectTasks);

router.post(
  '/',
  requireRole('admin'),
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').optional().isString(),
    body('assignedTo').isMongoId().withMessage('Valid assignee required'),
    body('projectId').isMongoId().withMessage('Valid project required'),
    body('deadline').optional().isISO8601().toDate(),
    body('status')
      .optional()
      .isIn(['pending', 'in-progress', 'completed'])
      .withMessage('Invalid status'),
  ],
  createTask
);

router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid task id'),
    body('title').optional().trim().notEmpty(),
    body('description').optional().isString(),
    body('status').optional().isIn(['pending', 'in-progress', 'completed']),
    body('deadline').optional().isISO8601().toDate(),
    body('assignedTo').optional().isMongoId(),
  ],
  updateTask
);

router.delete('/:id', requireRole('admin'), [param('id').isMongoId().withMessage('Invalid task id')], deleteTask);

module.exports = router;
