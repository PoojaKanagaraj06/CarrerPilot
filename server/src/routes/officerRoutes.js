import { Router } from 'express';
import * as officerController from '../controllers/officerController.js';
import { authorize, protect, requireInstitutionScope } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(protect, authorize(ROLES.PLACEMENT_OFFICER, ROLES.INSTITUTION_ADMIN), requireInstitutionScope);

router.get('/summary', officerController.getOfficerWorkspaceSummary);
router.get('/students', officerController.listOfficerStudents);
router.get('/analytics', officerController.getPlacementAnalytics);
router.get('/skill-gaps', officerController.getSkillGapReport);

export default router;
