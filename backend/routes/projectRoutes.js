const { Router } = require('express');
const { body, param } = require('express-validator');
const { authMiddleware } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const { listProjects, createProject, addMember, removeMember } = require('../controllers/projectController');

const router = Router();

router.use(authMiddleware);

router.get('/', listProjects);

router.post(
  '/',
  requireRole('admin'),
  [
    body('name').trim().notEmpty().withMessage('Project name is required'),
    body('description').optional().isString(),
  ],
  createProject
);

router.post(
  '/:projectId/members',
  requireRole('admin'),
  [
    param('projectId').isMongoId().withMessage('Invalid project id'),
    body('email').isEmail().normalizeEmail().withMessage('Valid member email required'),
  ],
  addMember
);

router.delete(
  '/:projectId/members/:userId',
  requireRole('admin'),
  [
    param('projectId').isMongoId().withMessage('Invalid project id'),
    param('userId').isMongoId().withMessage('Invalid user id'),
  ],
  removeMember
);

module.exports = router;
