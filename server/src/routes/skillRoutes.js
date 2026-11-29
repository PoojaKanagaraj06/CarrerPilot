import { Router } from 'express';
import * as skillController from '../controllers/skillController.js';
import { authorize, protect } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import { createSkillSchema, updateSkillSchema } from '../validators/phase3Validators.js';

const router = Router();

router.use(protect, authorize(ROLES.STUDENT));

router.get('/', skillController.listSkills);
router.post('/', validateBody(createSkillSchema), skillController.createCustomSkill);
router.patch('/:id', validateBody(updateSkillSchema), skillController.updateSkill);
router.delete('/:id', skillController.deleteCustomSkill);

export default router;
