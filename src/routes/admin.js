const express = require('express');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { requireOwner } = require('../middleware/roles');

const router = express.Router();

// Owner creates admin
router.post('/admins/:id', auth, requireOwner, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.isDeleted) {
      return res.status(404).json({ message: 'User not found' });
    }
    user.role = 'admin';
    await user.save();
    res.json({ message: 'User promoted to admin' });
  } catch (err) {
    console.error('Promote admin error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Owner removes admin
router.delete('/admins/:id', auth, requireOwner, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.isDeleted) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (user.role === 'owner') {
      return res.status(400).json({ message: 'Cannot change owner role' });
    }
    user.role = 'user';
    await user.save();
    res.json({ message: 'User demoted from admin' });
  } catch (err) {
    console.error('Demote admin error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
