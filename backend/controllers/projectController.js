const { validationResult } = require('express-validator');
const Project = require('../models/Project');
const User = require('../models/User');

async function listProjects(req, res, next) {
  try {
    const userId = req.user.userId;
    const projects = await Project.find({
      $or: [{ createdBy: userId }, { members: userId }],
    })
      .populate('createdBy', 'name email')
      .populate('members', 'name email role')
      .sort({ updatedAt: -1 });
    res.json(projects);
  } catch (e) {
    next(e);
  }
}

async function createProject(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }
    const { name, description } = req.body;
    const project = await Project.create({
      name,
      description: description || '',
      createdBy: req.user.userId,
      members: [req.user.userId],
    });
    await project.populate([
      { path: 'createdBy', select: 'name email' },
      { path: 'members', select: 'name email role' },
    ]);
    res.status(201).json(project);
  } catch (e) {
    next(e);
  }
}

async function addMember(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }
    const { projectId } = req.params;
    const { email } = req.body;
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: 'User with this email not found' });
    }
    const idStr = user._id.toString();
    if (project.members.some((m) => m.toString() === idStr)) {
      return res.status(400).json({ message: 'User is already a member' });
    }
    project.members.push(user._id);
    await project.save();
    await project.populate([
      { path: 'createdBy', select: 'name email' },
      { path: 'members', select: 'name email role' },
    ]);
    res.json(project);
  } catch (e) {
    next(e);
  }
}

async function removeMember(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { projectId, userId } = req.params;
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (project.createdBy.toString() === userId) {
      return res.status(400).json({ message: 'Project creator cannot be removed from members' });
    }

    const before = project.members.length;
    project.members = project.members.filter((m) => m.toString() !== userId);
    if (before === project.members.length) {
      return res.status(404).json({ message: 'User is not a project member' });
    }

    await project.save();
    await project.populate([
      { path: 'createdBy', select: 'name email' },
      { path: 'members', select: 'name email role' },
    ]);
    res.json(project);
  } catch (e) {
    next(e);
  }
}

module.exports = { listProjects, createProject, addMember, removeMember };
