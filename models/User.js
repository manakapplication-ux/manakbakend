const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    phone: { type: String, unique: true, required: true },
    email: { type: String, required: true },
    pin: { type: String }, // 4 digit pin, stored as plain text for now per request simplicity, ideally hashed
    createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('User', UserSchema);
