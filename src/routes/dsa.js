import { Router } from 'express';
import { catalog, flat, topics } from '../controllers/dsaController.js';

const router = Router();

router.get('/catalog', catalog);
router.get('/flat', flat);
router.get('/topics', topics);

export default router;
