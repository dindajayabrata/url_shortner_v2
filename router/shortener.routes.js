import { requireLogin } from '../middleware/auth.js';
import express from 'express';
const router = express.Router();
import {
    getShortnerPage,
    dataReciveByPost,
    linkRedirect,
    showEditLink,
    updateLink,
    deleteLink,
    getClickCounts
} from '../controlers/dataRecive.controler.js';
router.get('/', requireLogin, getShortnerPage);
router.post('/', requireLogin, dataReciveByPost);
router.get('/edit/:id', requireLogin, showEditLink);
router.post('/edit/:id', requireLogin, updateLink);
router.post('/delete/:id', requireLogin, deleteLink);
router.get('/api/click-counts', requireLogin, getClickCounts);
router.get('/:shorten_code', linkRedirect);

export const shortenerRoutes = router;