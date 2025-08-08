const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
    name: String,
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, default: 'user' },
    isVerified: { type: Boolean, default: false },
    emailToken: String,
    emailTokenExpire: Date,
    resetToken: String,
    resetTokenExpire: Date
}, {
    timestamps: true
});

module.exports = mongoose.model("Auth", UserSchema);