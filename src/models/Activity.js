const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  {
    type: { type: String, required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    targetUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    targetPost: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', default: null },
    meta: { type: Object, default: {} },
  },
  { timestamps: true }
);

const Activity = mongoose.model('Activity', activitySchema);

module.exports = Activity;
