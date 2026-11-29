import { Router } from 'express';
import * as analyticsController from '../controllers/analyticsController.js';
import { authorize, protect } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(protect, authorize(ROLES.STUDENT));

router.get('/student-dashboard', analyticsController.getStudentDashboard);
router.get('/readiness', analyticsController.getReadinessAnalytics);

export default router;
