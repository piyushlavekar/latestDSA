import { Router } from 'express';
import { list, upsert, stats, dueRevisions } from '../controllers/progressController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/', list);
router.post('/', upsert);
router.get('/stats', stats);
router.get('/revisions', dueRevisions);

export default router;
