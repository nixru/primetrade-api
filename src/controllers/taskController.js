const Task = require('../models/Task');
const { sendSuccess, sendError, sendPaginated } = require('../utils/response');
const logger = require('../utils/logger');

const getTasks = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);
    const skip = (page - 1) * limit;
    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
    const isAdmin = req.user.role === 'admin';

    const filter = isAdmin ? {} : { owner: req.user._id };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.search) filter.$text = { $search: req.query.search };

    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .populate('owner', 'name email')
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limit)
        .lean(),
      Task.countDocuments(filter),
    ]);

    return sendPaginated(res, tasks, {
      page, limit, total,
      pages: Math.ceil(total / limit),
      hasNext: page * limit < total,
      hasPrev: page > 1,
    }, `${total} task(s) found`);
  } catch (error) {
    throw error;
  }
};

const getTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).populate('owner', 'name email');
    if (!task) return sendError(res, 'Task not found.', 404);
    if (req.user.role !== 'admin' && task.owner._id.toString() !== req.user._id.toString()) {
      return sendError(res, 'Not authorized to view this task.', 403);
    }
    return sendSuccess(res, { task }, 'Task fetched successfully');
  } catch (error) {
    throw error;
  }
};

const createTask = async (req, res) => {
  try {
    const task = await Task.create({ ...req.body, owner: req.user._id });
    await task.populate('owner', 'name email');
    logger.info(`Task created: "${task.title}" by ${req.user._id}`);
    return sendSuccess(res, { task }, 'Task created successfully', 201);
  } catch (error) {
    throw error;
  }
};

const updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return sendError(res, 'Task not found.', 404);
    if (req.user.role !== 'admin' && task.owner.toString() !== req.user._id.toString()) {
      return sendError(res, 'Not authorized to update this task.', 403);
    }

    const allowedFields = ['title', 'description', 'status', 'priority', 'dueDate', 'tags'];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const updatedTask = await Task.findByIdAndUpdate(req.params.id, updates, {
      new: true, runValidators: true,
    }).populate('owner', 'name email');

    return sendSuccess(res, { task: updatedTask }, 'Task updated successfully');
  } catch (error) {
    throw error;
  }
};

const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return sendError(res, 'Task not found.', 404);
    if (req.user.role !== 'admin' && task.owner.toString() !== req.user._id.toString()) {
      return sendError(res, 'Not authorized to delete this task.', 403);
    }
    await task.deleteOne();
    return sendSuccess(res, {}, 'Task deleted successfully');
  } catch (error) {
    throw error;
  }
};

const getTaskStats = async (req, res) => {
  try {
    const matchFilter = req.user.role === 'admin' ? {} : { owner: req.user._id };
    const stats = await Task.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          todo: { $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] } },
          in_progress: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
          done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
          high_priority: { $sum: { $cond: [{ $eq: ['$priority', 'high'] }, 1, 0] } },
          overdue: {
            $sum: {
              $cond: [
                { $and: [{ $lt: ['$dueDate', new Date()] }, { $ne: ['$status', 'done'] }] },
                1, 0,
              ],
            },
          },
        },
      },
    ]);
    return sendSuccess(res, { stats: stats[0] || {} }, 'Stats fetched successfully');
  } catch (error) {
    throw error;
  }
};

module.exports = { getTasks, getTask, createTask, updateTask, deleteTask, getTaskStats };