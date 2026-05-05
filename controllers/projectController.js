import Project from '../models/Project.js';
import User    from '../models/User.js';

/* ── GET /api/projects ───────────────────────── */
export const getProjects = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === 'admin';

    // Admin sees all projects; member sees only projects they belong to
    const filter = isAdmin
      ? {}
      : { members: req.user._id };

    const projects = await Project.find(filter)
      .populate('members', 'name email role')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: projects.length, data: projects });
  } catch (err) {
    next(err);
  }
};

/* ── POST /api/projects ──────────────────────── */
export const createProject = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: 'Project name is required.' });
    }

    const project = await Project.create({
      name,
      description,
      createdBy: req.user._id,
      members: [req.user._id],   // creator is automatically a member
    });

    const populated = await project.populate('members', 'name email role');
    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
};

/* ── POST /api/projects/:id/members ─────────── */
export const addMember = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ success: false, message: `No user found with email: ${email}` });
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const alreadyMember = project.members.some(m => String(m) === String(user._id));
    if (alreadyMember) {
      return res.status(409).json({ success: false, message: 'User is already a member of this project.' });
    }

    project.members.push(user._id);
    await project.save();

    const populated = await project.populate('members', 'name email role');
    res.json({ success: true, message: 'Member added successfully.', data: populated });
  } catch (err) {
    next(err);
  }
};

/* ── DELETE /api/projects/:id/members/:userId ─ */
export const removeMember = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    project.members = project.members.filter(m => String(m) !== String(req.params.userId));
    await project.save();

    res.json({ success: true, message: 'Member removed.' });
  } catch (err) {
    next(err);
  }
};
