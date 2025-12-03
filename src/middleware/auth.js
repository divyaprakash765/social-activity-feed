const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user || user.isDeleted) {
      return res.status(401).json({ message: 'User not found or deleted' });
    }
    req.user = { id: user._id.toString(), role: user.role, username: user.username, name: user.name };
    next();
  } catch (err) {
    console.error(err);
    res.status(401).json({ message: 'Token failed' });
  }
};

module.exports = auth;
