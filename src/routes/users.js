const express = require('express');
const router = express.Router();
const { getAllUsers, getUser, updateUserRole, toggleUserStatus, deleteUser } = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const { mongoIdRule, paginationRules, validate } = require('../middleware/validate');

router.use(protect, authorize('admin'));

/**
 * @swagger
 * /api/v1/users:
 *   get:
 *     summary: Get all users - Admin only
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: query, name: page, schema: { type: integer } }
 *       - { in: query, name: limit, schema: { type: integer } }
 *     responses:
 *       200: { description: User list }
 *       403: { description: Admin only }
 */
router.get('/', paginationRules, validate, getAllUsers);

/**
 * @swagger
 * /api/v1/users/{id}:
 *   get:
 *     summary: Get user by ID - Admin only
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: User object }
 *       404: { description: Not found }
 */
router.get('/:id', mongoIdRule, validate, getUser);

/**
 * @swagger
 * /api/v1/users/{id}/role:
 *   patch:
 *     summary: Change user role - Admin only
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               role: { type: string, enum: [user, admin] }
 *     responses:
 *       200: { description: Role updated }
 */
router.patch('/:id/role', mongoIdRule, validate, updateUserRole);

/**
 * @swagger
 * /api/v1/users/{id}/status:
 *   patch:
 *     summary: Toggle user status - Admin only
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Status toggled }
 */
router.patch('/:id/status', mongoIdRule, validate, toggleUserStatus);

/**
 * @swagger
 * /api/v1/users/{id}:
 *   delete:
 *     summary: Delete user - Admin only
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: User deleted }
 */
router.delete('/:id', mongoIdRule, validate, deleteUser);

module.exports = router;