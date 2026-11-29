import { Router } from 'express';
import * as jobController from '../controllers/jobController.js';
import { authorize, protect } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(protect);
router.get('/', jobController.listJobSources);
router.post('/sync', authorize(ROLES.STUDENT, ROLES.INSTITUTION_ADMIN), jobController.syncJobSources);

export default router;
