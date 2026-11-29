import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { authorize, protect, requireInstitutionScope } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import {
  createOfficerSchema,
  updateInstitutionSchema,
  updateOfficerSchema,
} from '../validators/institutionValidators.js';

const router = Router();

router.use(protect, authorize(ROLES.INSTITUTION_ADMIN), requireInstitutionScope);

router.get('/overview', adminController.getAdminOverview);
router.patch('/institution', validateBody(updateInstitutionSchema), adminController.updateInstitution);
router.post('/institution/regenerate-invite', adminController.regenerateInviteCode);
router.get('/officers', adminController.listOfficers);
router.post('/officers', validateBody(createOfficerSchema), adminController.createOfficer);
router.patch('/officers/:id', validateBody(updateOfficerSchema), adminController.updateOfficer);
router.get('/audit-logs', adminController.getAuditLogs);

export default router;
