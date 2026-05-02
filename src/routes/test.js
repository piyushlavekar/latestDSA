import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { generate } from '../controllers/testController.js';

const router = Router();

router.use(requireAuth);
router.post('/generate', generate);

export default router;
