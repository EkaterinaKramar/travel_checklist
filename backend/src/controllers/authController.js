const authService = require('../services/authService');
const db = require('../config/db');

exports.register = async (req, res, next) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required' });
    try {
        // Проверка на существующего пользователя
        const existing = await new Promise((resolve, reject) => {
            db.get('SELECT id FROM users WHERE email = ?', [email], (err, row) => {
                if (err) reject(err);
                resolve(row);
            });
        });
        if (existing) return res.status(400).json({ message: 'User already exists' });

        const hashedPassword = await authService.hashPassword(password);
        await new Promise((resolve, reject) => {
            db.run('INSERT INTO users (email, password_hash) VALUES (?, ?)', [email, hashedPassword], function(err) {
                if (err) reject(err);
                resolve(this.lastID);
            });
        });
        res.status(201).json({ message: 'User registered successfully' });
    } catch (err) {
        next(err);
    }
};

exports.login = async (req, res, next) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required' });
    try {
        const user = await new Promise((resolve, reject) => {
            db.get('SELECT * FROM users WHERE email = ?', [email], (err, row) => {
                if (err) reject(err);
                resolve(row);
            });
        });
        if (!user) return res.status(401).json({ message: 'Invalid credentials' });

        const valid = await authService.comparePassword(password, user.password_hash);
        if (!valid) return res.status(401).json({ message: 'Invalid credentials' });

        const token = authService.generateToken(user.id);
        res.json({ token, userId: user.id, email: user.email });
    } catch (err) {
        next(err);
    }
};