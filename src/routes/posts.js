const express = require('express');
const Post = require('../models/Post');
const Activity = require('../models/Activity');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');
const ACTIVITY_TYPES = require('../utils/activityTypes');

const router = express.Router();

// Create post
router.post('/', auth, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content) {
      return res.status(400).json({ message: 'Content is required' });
    }

    const post = await Post.create({ author: req.user.id, content });

    await Activity.create({
      type: ACTIVITY_TYPES.POST_CREATED,
      actor: req.user.id,
      targetPost: post._id,
    });

    res.status(201).json(post);
  } catch (err) {
    console.error('Create post error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// List posts for feed (excluding blocked users' posts)
router.get('/', auth, async (req, res) => {
  try {
    const me = await User.findById(req.user.id);
    const blockedIds = me.blockedUsers.map((id) => id.toString());

    const posts = await Post.find({ isDeleted: false })
      .populate('author', 'username name')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const visible = posts.filter((p) => !blockedIds.includes(p.author._id.toString()));

    res.json(visible);
  } catch (err) {
    console.error('List posts error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Like post
router.post('/:id/like', auth, async (req, res) => {
  try {
    const postId = req.params.id;
    const post = await Post.findById(postId);
    if (!post || post.isDeleted) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // We don't store likes separately; just log activity. In real app you'd have Like model.
    const existingLike = await Activity.findOne({
      type: ACTIVITY_TYPES.POST_LIKED,
      actor: req.user.id,
      targetPost: postId,
    });

    if (existingLike) {
      return res.status(400).json({ message: 'Already liked' });
    }

    await Activity.create({
      type: ACTIVITY_TYPES.POST_LIKED,
      actor: req.user.id,
      targetPost: postId,
    });

    res.json({ message: 'Post liked' });
  } catch (err) {
    console.error('Like post error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Unlike (remove like activity)
router.post('/:id/unlike', auth, async (req, res) => {
  try {
    const postId = req.params.id;
    const deleted = await Activity.findOneAndDelete({
      type: ACTIVITY_TYPES.POST_LIKED,
      actor: req.user.id,
      targetPost: postId,
    });
    if (!deleted) {
      return res.status(400).json({ message: 'Like not found' });
    }
    res.json({ message: 'Post unliked' });
  } catch (err) {
    console.error('Unlike post error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete post (author or admin/owner)
router.delete('/:id', auth, async (req, res) => {
  try {
    const postId = req.params.id;
    const post = await Post.findById(postId);
    if (!post || post.isDeleted) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const isOwner = post.author.toString() === req.user.id;
    const isAdminOrOwner = ['admin', 'owner'].includes(req.user.role);

    if (!isOwner && !isAdminOrOwner) {
      return res.status(403).json({ message: 'Not allowed to delete this post' });
    }

    post.isDeleted = true;
    post.deletedBy = req.user.id;
    await post.save();

    if (!isOwner && isAdminOrOwner) {
      await Activity.create({
        type: ACTIVITY_TYPES.POST_DELETED,
        actor: req.user.id,
        targetPost: postId,
      });
    }

    res.json({ message: 'Post deleted' });
  } catch (err) {
    console.error('Delete post error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
