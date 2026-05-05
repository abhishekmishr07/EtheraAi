import User from '../models/User.js';

/* ─── helpers ─────────────────────────────────── */
const sendToken = (res, user, statusCode = 200) => {
  const token = user.generateToken();
  const userObj = {
    id:    user._id,
    name:  user.name,
    email: user.email,
    role:  user.role,
  };
  res.status(statusCode).json({ success: true, token, user: userObj });
};

/* ─── POST /api/auth/signup ───────────────────── */
export const signup = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email and password are required.' });
    }

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    // Only allow 'admin' role if explicitly passed AND no admin exists yet (first-user bootstrap)
    const adminCount = await User.countDocuments({ role: 'admin' });
    const assignedRole = (role === 'admin' && adminCount === 0) ? 'admin' : 'member';

    const user = await User.create({ name, email, password, role: assignedRole });
    sendToken(res, user, 201);
  } catch (err) {
    next(err);
  }
};

/* ─── POST /api/auth/login ────────────────────── */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    // +password because field has select:false
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    sendToken(res, user);
  } catch (err) {
    next(err);
  }
};

/* ─── GET /api/auth/me ────────────────────────── */
export const getMe = async (req, res) => {
  const user = req.user;
  res.json({
    success: true,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
};
