const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/jwt');

exports.hashPassword = async (password) => {
    return bcrypt.hash(password, 10);
};

exports.comparePassword = async (password, hash) => {
    return bcrypt.compare(password, hash);
};

exports.generateToken = (userId) => {
    return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
};