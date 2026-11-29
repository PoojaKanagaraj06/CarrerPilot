import { Router } from 'express';
import * as driveController from '../controllers/driveController.js';
import { authorize, protect, requireInstitutionScope } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import {
  registerForDriveSchema,
  updateRegistrationStatusSchema,
} from '../validators/phase5Validators.js';

const router = Router();

router.use(protect, requireInstitutionScope);

router.get('/my', authorize(ROLES.STUDENT), driveController.getMyRegistrations);
router.post(
  '/',
  authorize(ROLES.STUDENT),
  validateBody(registerForDriveSchema),
  driveController.registerForDrive
);
router.patch(
  '/:id/status',
  authorize(ROLES.PLACEMENT_OFFICER, ROLES.INSTITUTION_ADMIN),
  validateBody(updateRegistrationStatusSchema),
  driveController.updateRegistrationStatus
);

export default router;
