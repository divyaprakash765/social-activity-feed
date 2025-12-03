const express = require('express');
const Activity = require('../models/Activity');
const User = require('../models/User');
const Post = require('../models/Post');
const auth = require('../middleware/auth');

const router = express.Router();

// Helper to convert activity to display string
const formatActivity = (activity) => {
  const actorName = activity.actor?.username || 'Someone';
  const targetUserName = activity.targetUser?.username;
  const postAuthorName = activity.targetPost?.author?.username;

  switch (activity.type) {
    case 'POST_CREATED':
      return `${actorName} made a post`;
    case 'POST_LIKED':
      return `${actorName} liked ${postAuthorName}'s post`;
    case 'USER_FOLLOWED':
      return `${actorName} followed ${targetUserName}`;
    case 'USER_BLOCKED':
      return `${actorName} blocked ${targetUserName}`;
    case 'USER_DELETED':
      return `User ${targetUserName} deleted by ${actorName}`;
    case 'POST_DELETED':
      return `A post was deleted by ${actorName}`;
    default:
      return 'Unknown activity';
  }
};

// Activity feed for all network (respect blocks)
router.get('/', auth, async (req, res) => {
  try {
    const me = await User.findById(req.user.id);
    const blockedIds = me.blockedUsers.map((id) => id.toString());

    const activities = await Activity.find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('actor', 'username name')
      .populate('targetUser', 'username name')
      .populate({
        path: 'targetPost',
        populate: { path: 'author', select: 'username name' },
      })
      .lean();

    const visible = activities.filter((a) => {
      if (!a.actor) return false;
      const actorId = a.actor._id.toString();
      // hide if actor is blocked by me
      if (blockedIds.includes(actorId)) return false;
      // hide if post author is blocked
      if (a.targetPost && a.targetPost.author) {
        const postAuthorId = a.targetPost.author._id.toString();
        if (blockedIds.includes(postAuthorId)) return false;
      }
      // hide if target user is blocked
      if (a.targetUser) {
        const targetId = a.targetUser._id.toString();
        if (blockedIds.includes(targetId)) return false;
      }
      return true;
    });

    const formatted = visible.map((a) => ({
      id: a._id,
      type: a.type,
      text: formatActivity(a),
      createdAt: a.createdAt,
    }));

    res.json(formatted);
  } catch (err) {
    console.error('List activities error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
