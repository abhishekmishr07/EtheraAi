import Task from '../models/Task.js';

export const requireTaskOwnership = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    if (req.user?.role === 'admin') {
      req.task = task;
      return next();
    }

    if (String(task.assignedTo) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'You can only access tasks assigned to you.' });
    }

    req.task = task;
    next();
  } catch (err) {
    next(err);
  }
};
