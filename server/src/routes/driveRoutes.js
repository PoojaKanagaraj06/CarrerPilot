import { Router } from 'express';
import * as driveController from '../controllers/driveController.js';
import { authorize, protect, requireInstitutionScope } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import { createDriveSchema, updateDriveSchema } from '../validators/phase5Validators.js';

const router = Router();

router.use(protect);

router.get('/', driveController.listDrives);

router.post(
  '/',
  authorize(ROLES.PLACEMENT_OFFICER, ROLES.INSTITUTION_ADMIN),
  requireInstitutionScope,
  validateBody(createDriveSchema),
  driveController.createDrive
);

router.patch(
  '/:id',
  authorize(ROLES.PLACEMENT_OFFICER, ROLES.INSTITUTION_ADMIN),
  requireInstitutionScope,
  validateBody(updateDriveSchema),
  driveController.updateDrive
);

router.delete(
  '/:id',
  authorize(ROLES.PLACEMENT_OFFICER, ROLES.INSTITUTION_ADMIN),
  requireInstitutionScope,
  driveController.deleteOrArchiveDrive
);

router.get(
  '/:id/registrations',
  authorize(ROLES.PLACEMENT_OFFICER, ROLES.INSTITUTION_ADMIN),
  requireInstitutionScope,
  driveController.getDriveRegistrations
);

export default router;
