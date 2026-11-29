import { Router } from 'express';
import * as applicationController from '../controllers/applicationController.js';
import { authorize, protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import {
  addRoundSchema,
  createApplicationSchema,
  updateApplicationSchema,
} from '../validators/phase2Validators.js';

const router = Router();

router.use(protect, authorize(ROLES.STUDENT));

router.get('/', applicationController.listApplications);
router.post('/', validateBody(createApplicationSchema), applicationController.createApplication);
router.patch('/:id', validateBody(updateApplicationSchema), applicationController.updateApplication);
router.post('/:id/rounds', validateBody(addRoundSchema), applicationController.addInterviewRound);
router.delete('/:id', applicationController.deleteApplication);

export default router;
