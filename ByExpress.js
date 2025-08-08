import express from 'express';
import { shortenerRoutes } from './router/shortener.routes.js';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import mongoose from './db/mongoose.js';
import authRoutes from './router/auth.routes.js';
import dotenv from 'dotenv';
const app = express();
dotenv.config();
app.use(session({
    secret: process.env.SESSION_SECRET || 'fallback_secret',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ client: mongoose.connection.getClient() }),
    cookie: {
        maxAge: 1000 * 60 * 60,
        secure: process.env.NODE_ENV === 'production'
    }
}));
app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));
app.set('view engine', 'ejs');
app.set('views', './views');
app.use(authRoutes);
app.use(shortenerRoutes);

app.use((req, res) => {
    res.status(404).render('error', { error: 'Page not found' });
});

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).render('error', { error: 'Something broke!' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});