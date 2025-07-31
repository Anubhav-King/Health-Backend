import express from 'express';
import { upsertProgress, getMyProgress, getMyProgressRange } from '../controllers/progressController.js';
import { authenticateUser  } from '../middleware/auth.js';

const router = express.Router();

router.post('/', authenticateUser , upsertProgress);
router.get('/me', authenticateUser , getMyProgress);
router.get('/me/range', authenticateUser , getMyProgressRange);

export default router;
