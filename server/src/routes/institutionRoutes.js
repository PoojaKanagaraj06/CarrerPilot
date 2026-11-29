import { Router } from 'express';
import * as institutionController from '../controllers/institutionController.js';
import { protect, requireInstitutionScope } from '../middleware/auth.js';

const router = Router();

router.get('/verify-invite/:code', institutionController.verifyInviteCode);
router.get('/current', protect, requireInstitutionScope, institutionController.getCurrentInstitution);

export default router;
