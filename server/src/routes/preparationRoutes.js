import { Router } from 'express';
import * as skillController from '../controllers/skillController.js';
import { authorize, protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import { logPreparationSchema } from '../validators/phase3Validators.js';

const router = Router();

router.use(protect, authorize(ROLES.STUDENT));

router.get('/logs', skillController.getPreparationLogs);
router.post('/logs', validateBody(logPreparationSchema), skillController.logPreparationSession);
router.get('/analytics', skillController.getPreparationAnalytics);

export default router;
