import crypto from 'crypto';
import { Link } from '../models/Link.js';

const isValidUrl = (string) => {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
};
const normalizeUrl = (url) => {
    if (!/^https?:\/\//i.test(url)) {
        return 'http://' + url;
    }
    return url;
};
const generateUniqueShortCode = async () => {
    let shortCode;
    let attempts = 0;
    const maxAttempts = 10;

    do {
        shortCode = crypto.randomBytes(4).toString('hex');
        attempts++;
        if (attempts > maxAttempts) {
            throw new Error('Unable to generate unique shortcode');
        }
    } while (await Link.findOne({ shortCode }));

    return shortCode;
};

export const getShortnerPage = async (req, res) => {
    try {
        const links = await Link.find({
            user: req.session.userId,
            isActive: true
        }).sort({ createdAt: -1 });

        return res.render('index', {
            links,
            host: req.get('host'),
            userId: req.session.userId,
            username: req.session.username
        });
    } catch (err) {
        console.error('Error fetching links:', err);
        res.status(500).render('error', { error: 'Internal server error' });
    }
};

export const dataReciveByPost = async (req, res) => {
    try {
        const { url, shortcode } = req.body;

        if (!url) {
            return res.status(400).render('index', {
                error: 'URL is required',
                links: await Link.find({ user: req.session.userId }).sort({ createdAt: -1 }),
                host: req.get('host'),
                userId: req.session.userId,
                username: req.session.username
            });
        }

        // Validate URL
        const normalizedUrl = normalizeUrl(url);
        if (!isValidUrl(normalizedUrl)) {
            return res.status(400).render('index', {
                error: 'Invalid URL format',
                links: await Link.find({ user: req.session.userId }).sort({ createdAt: -1 }),
                host: req.get('host'),
                userId: req.session.userId,
                username: req.session.username
            });
        }

        // Check if custom shortcode is provided and validate it
        let finalShortCode = shortcode;
        if (shortcode) {
            // Validate shortcode format
            if (!/^[a-zA-Z0-9_-]+$/.test(shortcode) || shortcode.length < 3 || shortcode.length > 20) {
                return res.status(400).render('index', {
                    error: 'Shortcode must be 3-20 characters and contain only letters, numbers, hyphens, and underscores',
                    links: await Link.find({ user: req.session.userId }).sort({ createdAt: -1 }),
                    host: req.get('host'),
                    userId: req.session.userId,
                    username: req.session.username
                });
            }

            // Check if shortcode already exists
            const existingLink = await Link.findOne({ shortCode: shortcode });
            if (existingLink) {
                return res.status(400).render('index', {
                    error: 'Shortcode already exists. Please choose a different one.',
                    links: await Link.find({ user: req.session.userId }).sort({ createdAt: -1 }),
                    host: req.get('host'),
                    userId: req.session.userId,
                    username: req.session.username
                });
            }
        } else {
            // Generate unique shortcode
            finalShortCode = await generateUniqueShortCode();
        }

        // Create new link
        const newLink = new Link({
            originalUrl: normalizedUrl,
            shortCode: finalShortCode,
            user: req.session.userId
        });

        await newLink.save();
        res.redirect('/');
    } catch (err) {
        console.error('Error creating link:', err);
        res.status(500).render('error', { error: 'Internal server error' });
    }
};

export const linkRedirect = async (req, res) => {
    try {
        const { shorten_code } = req.params;
        console.log('LinkRedirect called with shortCode:', shorten_code);

        const link = await Link.findOne({
            shortCode: shorten_code,
            isActive: true
        });

        console.log('Found link:', link ? `ID: ${link._id}, clicks: ${link.clicks}` : 'NOT FOUND');

        if (!link) {
            console.log('Link not found or inactive');
            return res.status(404).render('error', { error: 'Shortened URL not found' });
        }

        // Increment click count
        const oldClicks = link.clicks;
        link.clicks += 1;
        await link.save();

        console.log(`Click count updated: ${oldClicks} → ${link.clicks}`);
        console.log('Redirecting to:', link.originalUrl);

        res.redirect(link.originalUrl);
    } catch (err) {
        console.error('Error redirecting:', err);
        res.status(500).render('error', { error: 'Internal server error' });
    }
};

// New functions for URL management
export const showEditLink = async (req, res) => {
    try {
        const { id } = req.params;
        const link = await Link.findOne({
            _id: id,
            user: req.session.userId
        });

        if (!link) {
            return res.status(404).render('error', { error: 'Link not found' });
        }

        res.render('edit-link', { link, userId: req.session.userId, username: req.session.username });
    } catch (err) {
        console.error('Error fetching link for edit:', err);
        res.status(500).render('error', { error: 'Internal server error' });
    }
};

export const updateLink = async (req, res) => {
    try {
        const { id } = req.params;
        const { url, shortcode } = req.body;

        const link = await Link.findOne({
            _id: id,
            user: req.session.userId
        });

        if (!link) {
            return res.status(404).render('error', { error: 'Link not found' });
        }

        if (!url) {
            return res.status(400).render('edit-link', {
                link,
                error: 'URL is required',
                userId: req.session.userId,
                username: req.session.username
            });
        }

        // Validate URL
        const normalizedUrl = normalizeUrl(url);
        if (!isValidUrl(normalizedUrl)) {
            return res.status(400).render('edit-link', {
                link,
                error: 'Invalid URL format',
                userId: req.session.userId,
                username: req.session.username
            });
        }

        // Check if new shortcode conflicts with existing one
        if (shortcode && shortcode !== link.shortCode) {
            if (!/^[a-zA-Z0-9_-]+$/.test(shortcode) || shortcode.length < 3 || shortcode.length > 20) {
                return res.status(400).render('edit-link', {
                    link,
                    error: 'Shortcode must be 3-20 characters and contain only letters, numbers, hyphens, and underscores',
                    userId: req.session.userId,
                    username: req.session.username
                });
            }

            const existingLink = await Link.findOne({ shortCode: shortcode });
            if (existingLink) {
                return res.status(400).render('edit-link', {
                    link,
                    error: 'Shortcode already exists. Please choose a different one.',
                    userId: req.session.userId,
                    username: req.session.username
                });
            }
        }
        // Update link
        link.originalUrl = normalizedUrl;
        if (shortcode) link.shortCode = shortcode;

        await link.save();
        res.redirect('/');
    } catch (err) {
        console.error('Error updating link:', err);
        res.status(500).render('error', { error: 'Internal server error' });
    }
};

export const deleteLink = async (req, res) => {
    try {
        const { id } = req.params;
        const link = await Link.findOne({
            _id: id,
            user: req.session.userId
        });

        if (!link) {
            return res.status(404).render('error', { error: 'Link not found' });
        }

        await Link.findByIdAndDelete(id);
        res.redirect('/');
    } catch (err) {
        console.error('Error deleting link:', err);
        res.status(500).render('error', { error: 'Internal server error' });
    }
};

// API endpoint to get updated click counts
export const getClickCounts = async (req, res) => {
    try {
        const links = await Link.find({
            user: req.session.userId,
            isActive: true
        }).select('_id clicks').sort({ createdAt: -1 });

        res.json(links);
    } catch (err) {
        console.error('Error fetching click counts:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
};
