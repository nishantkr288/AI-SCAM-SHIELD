import { Router } from 'express';
import {
  getAiHealthStatus,
  getHealthStatus,
} from '../controllers/health.controller.js';

const router = Router();

router.get('/health', getHealthStatus);
router.get('/health/ai', getAiHealthStatus);

export default router;
