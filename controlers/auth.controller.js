import { User } from '../models/User.js';
import bcrypt from 'bcryptjs';

export const showRegister = (req, res) => {
    res.render('register', { error: null });
};

export const register = async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.render('register', { error: 'All fields required.' });
        }
        if (username.length < 3 || username.length > 20) {
            return res.render('register', { error: 'Username must be 3-20 characters.' });
        }
        const existing = await User.findOne({ username });
        if (existing) {
            return res.render('register', { error: 'Username already exists.' });
        }
        const hash = await bcrypt.hash(password, 10);
        await User.create({ username, password: hash });
        res.redirect('/login');
    } catch (err) {
        console.error('Registration error:', err);
        res.render('register', { error: 'Something went wrong. Please try again.' });
    }
};

export const showLogin = (req, res) => {
    res.render('login', { error: null });
};

export const login = async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.render('login', { error: 'All fields required.' });
        }
        const user = await User.findOne({ username });
        if (!user) {
            return res.render('login', { error: 'Invalid credentials.' });
        }

        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            return res.render('login', { error: 'Invalid credentials.' });
        }
        req.session.userId = user._id;
        req.session.username = user.username;
        res.redirect('/');
    } catch (err) {
        console.error('Login error:', err);
        res.render('login', { error: 'Something went wrong. Please try again.' });
    }
};

export const logout = (req, res) => {
    try {
        req.session.destroy((err) => {
            if (err) {
                console.error('Logout error:', err);
                return res.redirect('/?error=logout_failed');
            }
            res.redirect('/login');
        });
    } catch (err) {
        console.error('Logout error:', err);
        res.redirect('/login');
    }
};