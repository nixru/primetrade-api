const User = require('../models/User');
const Task = require('../models/Task');
const { sendSuccess, sendError, sendPaginated } = require('../utils/response');
const logger = require('../utils/logger');

const getAllUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);
    const skip = (page - 1) * limit;
    const filter = {};
    if (req.query.role) filter.role = req.query.role;

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter),
    ]);
    return sendPaginated(res, users, {
      page, limit, total, pages: Math.ceil(total / limit),
    }, `${total} user(s) found`);
  } catch (error) { throw error; }
};

const getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return sendError(res, 'User not found.', 404);
    return sendSuccess(res, { user }, 'User fetched successfully');
  } catch (error) { throw error; }
};

const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) return sendError(res, 'Role must be user or admin.', 400);
    if (req.params.id === req.user._id.toString()) return sendError(res, 'Cannot change your own role.', 400);
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
    if (!user) return sendError(res, 'User not found.', 404);
    return sendSuccess(res, { user }, `User role updated to ${role}`);
  } catch (error) { throw error; }
};

const toggleUserStatus = async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return sendError(res, 'Cannot deactivate your own account.', 400);
    }
    const user = await User.findById(req.params.id);
    if (!user) return sendError(res, 'User not found.', 404);
    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });
    return sendSuccess(res, { user }, `User ${user.isActive ? 'activated' : 'deactivated'}`);
  } catch (error) { throw error; }
};

const deleteUser = async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return sendError(res, 'Cannot delete your own account.', 400);
    }
    const user = await User.findById(req.params.id);
    if (!user) return sendError(res, 'User not found.', 404);
    await Task.deleteMany({ owner: req.params.id });
    await user.deleteOne();
    return sendSuccess(res, {}, 'User deleted successfully');
  } catch (error) { throw error; }
};

module.exports = { getAllUsers, getUser, updateUserRole, toggleUserStatus, deleteUser };