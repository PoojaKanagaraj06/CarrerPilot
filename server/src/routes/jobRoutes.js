import { Router } from 'express';
import * as jobController from '../controllers/jobController.js';
import { authorize, protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import { manualJobSchema } from '../validators/phase2Validators.js';

const router = Router();

router.use(protect, authorize(ROLES.STUDENT));

router.get('/', jobController.listJobs);
router.post('/manual', validateBody(manualJobSchema), jobController.submitManualJob);
router.post('/:id/save', jobController.toggleSaveJob);
router.post('/:id/interested', jobController.toggleInterestedJob);

export default router;
