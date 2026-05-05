import express from 'express';
import {
  getProjects,
  createProject,
  addMember,
  removeMember,
} from '../controllers/projectController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// All project routes require authentication
router.use(protect);

router.route('/')
  .get(getProjects)                          // member sees own, admin sees all
  .post(adminOnly('admin'), createProject);  // only admin creates projects

router.route('/:id/members')
  .post(adminOnly('admin'), addMember);      // only admin adds members

router.route('/:id/members/:userId')
  .delete(adminOnly('admin'), removeMember); // only admin removes members

export default router;
