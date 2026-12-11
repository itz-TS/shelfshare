import { User } from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { ApiError } from '../utils/ApiError.js';

export async function register(req, res) {
  const exists = await User.exists({ email: req.body.email });
  if (exists) throw ApiError.conflict('An account with this email already exists');

  const user = await User.create(req.body);
  res.status(201).json({ user, token: signToken(user) });
}

export async function login(req, res) {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  // Same message for both cases so we don't leak which emails are registered
  if (!user || !(await user.comparePassword(req.body.password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  res.json({ user, token: signToken(user) });
}

export function me(req, res) {
  res.json({ user: req.user });
}
