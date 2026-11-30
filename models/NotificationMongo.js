const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  time: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const NotificationMongo = mongoose.model('NotificationMongo', notificationSchema);

module.exports = NotificationMongo;