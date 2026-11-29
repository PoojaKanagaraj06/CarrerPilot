import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerInstitutionSchema,
  registerStudentSchema,
  resetPasswordSchema,
  updateAccountProfileSchema,
} from '../validators/authValidators.js';

const router = Router();

router.post('/register/student', validateBody(registerStudentSchema), authController.registerStudent);
router.post('/register/institution', validateBody(registerInstitutionSchema), authController.registerInstitution);
router.post('/login', validateBody(loginSchema), authController.login);
router.post('/logout', authController.logout);
router.post('/forgot-password', validateBody(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', validateBody(resetPasswordSchema), authController.resetPassword);

router.get('/me', protect, authController.getMe);
router.patch('/profile', protect, validateBody(updateAccountProfileSchema), authController.updateAccountProfile);

export default router;
