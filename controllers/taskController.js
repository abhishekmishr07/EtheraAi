import Task    from '../models/Task.js';
import Project from '../models/Project.js';
import mongoose from 'mongoose';

const VALID_STATUSES = ['pending', 'in-progress', 'completed'];

const isProjectMember = (project, userId) =>
  project.members.some((memberId) => String(memberId) === String(userId));

/* ── GET /api/tasks/my ───────────────────────── */
export const getMyTasks = async (req, res, next) => {
  try {
    const tasks = await Task.find({ assignedTo: req.user._id })
      .populate('assignedTo', 'name email')
      .populate('projectId', 'name')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: tasks.length, data: tasks });
  } catch (err) {
    next(err);
  }
};

/* ── GET /api/tasks/project/:id ─────────────── */
export const getProjectTasks = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid project id.' });
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const tasks = await Task.find({ projectId: req.params.id })
      .populate('assignedTo', 'name email')
      .populate('projectId', 'name')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: tasks.length, data: tasks });
  } catch (err) {
    next(err);
  }
};

/* ── POST /api/tasks ─────────────────────────── */
export const createTask = async (req, res, next) => {
  try {
    const { title, description, projectId, assignedTo, deadline } = req.body;

    if (!title || !projectId) {
      return res.status(400).json({ success: false, message: 'Title and projectId are required.' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: `No project found with id: ${projectId}` });
    }

    if (!assignedTo) {
      return res.status(400).json({ success: false, message: 'assignedTo is required.' });
    }

    if (!isProjectMember(project, assignedTo)) {
      return res.status(400).json({ success: false, message: 'Assignee must be a project member.' });
    }

    const task = await Task.create({
      title,
      description,
      projectId,
      assignedTo,
      assignedBy: req.user._id,
      deadline:   deadline   || null,
    });

    const populated = await task.populate('assignedTo', 'name email');
    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
};

/* ── PATCH /api/tasks/:id ────────────────────── */
export const updateTask = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const task    = req.task || await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });

    if (!isAdmin && String(task.assignedTo) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'You can only update tasks assigned to you.' });
    }

    if (!isAdmin) {
      const nonStatusFields = Object.keys(req.body).filter((field) => field !== 'status');
      if (nonStatusFields.length) {
        return res.status(403).json({ success: false, message: 'Members can only update task status.' });
      }

      if (req.body.status === undefined) {
        return res.status(400).json({ success: false, message: 'Status is required for member updates.' });
      }

      if (!VALID_STATUSES.includes(req.body.status)) {
        return res.status(400).json({ success: false, message: 'Invalid task status.' });
      }
    }

    if (isAdmin && req.body.status !== undefined && !VALID_STATUSES.includes(req.body.status)) {
      return res.status(400).json({ success: false, message: 'Invalid task status.' });
    }

    if (isAdmin && req.body.assignedTo !== undefined) {
      const project = await Project.findById(task.projectId);
      if (!project) {
        return res.status(404).json({ success: false, message: 'Project not found for this task.' });
      }
      if (!isProjectMember(project, req.body.assignedTo)) {
        return res.status(400).json({ success: false, message: 'Assignee must be a project member.' });
      }
      task.assignedBy = req.user._id;
      task.assignedTo = req.body.assignedTo;
    }

    if (req.body.status !== undefined) task.status = req.body.status;
    if (isAdmin && req.body.title !== undefined) task.title = req.body.title;
    if (isAdmin && req.body.description !== undefined) task.description = req.body.description;
    if (isAdmin && req.body.deadline !== undefined) task.deadline = req.body.deadline;

    await task.save();

    const populated = await task.populate('assignedTo', 'name email');
    res.json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
};

/* ── DELETE /api/tasks/:id ───────────────────── */
export const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });
    res.json({ success: true, message: 'Task deleted.' });
  } catch (err) {
    next(err);
  }
};
