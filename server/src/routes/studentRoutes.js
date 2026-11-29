import { Router } from 'express';
import * as studentController from '../controllers/studentController.js';
import { authorize, protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import { joinInstitutionSchema, updateStudentProfileSchema } from '../validators/studentValidators.js';

const router = Router();

router.use(protect, authorize(ROLES.STUDENT));

router.get('/me/profile', studentController.getMyProfile);
router.put('/me/profile', validateBody(updateStudentProfileSchema), studentController.updateMyProfile);
router.post('/me/join-institution', validateBody(joinInstitutionSchema), studentController.joinInstitution);

export default router;
