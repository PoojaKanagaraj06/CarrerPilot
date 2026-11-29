import { Router } from 'express';
import * as interviewController from '../controllers/interviewController.js';
import { authorize, protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import { createInterviewSchema, updateInterviewSchema } from '../validators/phase3Validators.js';

const router = Router();

router.use(protect, authorize(ROLES.STUDENT));

router.get('/', interviewController.listInterviews);
router.post('/', validateBody(createInterviewSchema), interviewController.createInterview);
router.patch('/:id', validateBody(updateInterviewSchema), interviewController.updateInterview);
router.delete('/:id', interviewController.deleteInterview);

export default router;
