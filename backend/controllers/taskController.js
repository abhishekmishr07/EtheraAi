const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const Task = require('../models/Task');
const Project = require('../models/Project');

async function userCanAccessProject(userId, projectId, role = 'member') {
  const project = await Project.findById(projectId);
  if (!project) return null;
  if (role === 'admin') return project;
  const uid = userId.toString();
  const isOwner = project.createdBy.toString() === uid;
  const isMember = project.members.some((m) => m.toString() === uid);
  if (!isOwner && !isMember) return null;
  return project;
}

async function listTasks(req, res, next) {
  try {
    const { projectId } = req.query;
    const userId = req.user.userId;
    let filter = {};

    if (projectId) {
      const project = await userCanAccessProject(userId, projectId, req.user.role);
      if (!project) {
        return res.status(403).json({ message: 'Cannot access this project' });
      }
      filter.projectId = projectId;
    } else {
      const projects = await Project.find({
        $or: [{ createdBy: userId }, { members: userId }],
      }).select('_id');
      filter.projectId = { $in: projects.map((p) => p._id) };
    }

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email')
      .populate('projectId', 'name')
      .sort({ updatedAt: -1 });
    res.json(tasks);
  } catch (e) {
    next(e);
  }
}

async function listMyTasks(req, res, next) {
  try {
    const tasks = await Task.find({ assignedTo: req.user.userId })
      .populate('assignedTo', 'name email')
      .populate('projectId', 'name')
      .sort({ updatedAt: -1 });
    res.json(tasks);
  } catch (e) {
    next(e);
  }
}

async function listProjectTasks(req, res, next) {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can view full project tasks' });
    }
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid project id' });
    }
    const project = await userCanAccessProject(req.user.userId, id, req.user.role);
    if (!project) {
      return res.status(403).json({ message: 'Cannot access this project' });
    }
    const tasks = await Task.find({ projectId: id })
      .populate('assignedTo', 'name email')
      .populate('projectId', 'name')
      .sort({ updatedAt: -1 });
    res.json(tasks);
  } catch (e) {
    next(e);
  }
}

async function createTask(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can create tasks' });
    }
    const { title, description, assignedTo, projectId, deadline, status } = req.body;
    const project = await userCanAccessProject(req.user.userId, projectId, req.user.role);
    if (!project) {
      return res.status(403).json({ message: 'Cannot assign tasks to this project' });
    }
    const assigneeInProject =
      project.createdBy.toString() === assignedTo ||
      project.members.some((m) => m.toString() === assignedTo);
    if (!assigneeInProject) {
      return res.status(400).json({ message: 'Assignee must be a project member' });
    }
    const task = await Task.create({
      title,
      description: description || '',
      assignedTo,
      projectId,
      deadline: deadline ? new Date(deadline) : undefined,
      status: status && ['pending', 'in-progress', 'completed'].includes(status) ? status : 'pending',
    });
    await task.populate([
      { path: 'assignedTo', select: 'name email' },
      { path: 'projectId', select: 'name' },
    ]);
    res.status(201).json(task);
  } catch (e) {
    next(e);
  }
}

async function updateTask(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid task id' });
    }
    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    const project = await userCanAccessProject(req.user.userId, task.projectId, req.user.role);
    if (!project) {
      return res.status(403).json({ message: 'Cannot access this task' });
    }

    const isAdmin = req.user.role === 'admin';
    const isAssignee = task.assignedTo.toString() === req.user.userId;

    if (!isAdmin && !isAssignee) {
      return res.status(403).json({ message: 'You can only update tasks assigned to you' });
    }

    const { title, description, status, deadline, assignedTo } = req.body;

    if (isAdmin) {
      if (title !== undefined) task.title = title;
      if (description !== undefined) task.description = description;
      if (status !== undefined) task.status = status;
      if (deadline !== undefined) task.deadline = deadline ? new Date(deadline) : null;
      if (assignedTo !== undefined) {
        const assigneeInProject =
          project.createdBy.toString() === assignedTo ||
          project.members.some((m) => m.toString() === assignedTo);
        if (!assigneeInProject) {
          return res.status(400).json({ message: 'Assignee must be a project member' });
        }
        task.assignedTo = assignedTo;
      }
    } else {
      if (status === undefined) {
        return res.status(400).json({ message: 'Members may only update task status' });
      }
      const allowed = ['pending', 'in-progress', 'completed'];
      if (!allowed.includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
      }
      task.status = status;
    }

    await task.save();
    await task.populate([
      { path: 'assignedTo', select: 'name email' },
      { path: 'projectId', select: 'name' },
    ]);
    res.json(task);
  } catch (e) {
    next(e);
  }
}

async function deleteTask(req, res, next) {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can delete tasks' });
    }
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid task id' });
    }
    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    const project = await userCanAccessProject(req.user.userId, task.projectId, req.user.role);
    if (!project) {
      return res.status(403).json({ message: 'Cannot delete this task' });
    }
    await Task.deleteOne({ _id: id });
    res.json({ message: 'Task deleted' });
  } catch (e) {
    next(e);
  }
}

module.exports = { listTasks, listMyTasks, listProjectTasks, createTask, updateTask, deleteTask };
