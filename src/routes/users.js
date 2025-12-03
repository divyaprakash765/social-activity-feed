const express = require('express');
const User = require('../models/User');
const Follow = require('../models/Follow');
const Activity = require('../models/Activity');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');
const ACTIVITY_TYPES = require('../utils/activityTypes');

const router = express.Router();

// Get current user
router.get('/me', auth, async (req, res) => {
  const user = await User.findById(req.user.id).select('-password');
  res.json(user);
});

// Follow user
router.post('/:id/follow', auth, async (req, res) => {
  try {
    const targetId = req.params.id;
    if (targetId === req.user.id) {
      return res.status(400).json({ message: 'Cannot follow yourself' });
    }

    const target = await User.findById(targetId);
    if (!target || target.isDeleted) {
      return res.status(404).json({ message: 'Target user not found' });
    }

    await Follow.findOneAndUpdate(
      { follower: req.user.id, following: targetId },
      {},
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await Activity.create({
      type: ACTIVITY_TYPES.USER_FOLLOWED,
      actor: req.user.id,
      targetUser: targetId,
    });

    res.json({ message: 'Followed user' });
  } catch (err) {
    console.error('Follow error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Block user
router.post('/:id/block', auth, async (req, res) => {
  try {
    const targetId = req.params.id;
    if (targetId === req.user.id) {
      return res.status(400).json({ message: 'Cannot block yourself' });
    }

    const user = await User.findById(req.user.id);
    if (!user.blockedUsers.includes(targetId)) {
      user.blockedUsers.push(targetId);
      await user.save();
    }

    await Activity.create({
      type: ACTIVITY_TYPES.USER_BLOCKED,
      actor: req.user.id,
      targetUser: targetId,
    });

    res.json({ message: 'User blocked' });
  } catch (err) {
    console.error('Block error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Unblock user
router.post('/:id/unblock', auth, async (req, res) => {
  try {
    const targetId = req.params.id;
    const user = await User.findById(req.user.id);
    user.blockedUsers = user.blockedUsers.filter((id) => id.toString() !== targetId);
    await user.save();
    res.json({ message: 'User unblocked' });
  } catch (err) {
    console.error('Unblock error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Admin/Owner delete user
router.delete('/:id', auth, requireRole('admin', 'owner'), async (req, res) => {
  try {
    const targetId = req.params.id;
    const target = await User.findById(targetId);
    if (!target || target.isDeleted) {
      return res.status(404).json({ message: 'User not found' });
    }

    target.isDeleted = true;
    await target.save();

    await Activity.create({
      type: ACTIVITY_TYPES.USER_DELETED,
      actor: req.user.id,
      targetUser: targetId,
    });

    res.json({ message: 'User deleted' });
  } catch (err) {
    console.error('Delete user error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
