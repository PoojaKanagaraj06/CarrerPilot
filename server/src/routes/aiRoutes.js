import { Router } from 'express';
import * as aiController from '../controllers/aiController.js';
import { authorize, protect } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(protect, authorize(ROLES.STUDENT));

router.get('/daily-recommendation', aiController.getDailyRecommendation);
router.get('/study-plans', aiController.listStudyPlans);
router.post('/study-plan', aiController.createStudyPlan);
router.patch('/study-plans/:planId/tasks/:taskId/toggle', aiController.toggleStudyTask);
router.post('/interview-feedback', aiController.analyzeInterviewFeedback);
router.post('/skill-gap-explanation', aiController.explainSkillGap);
router.post('/mock-questions', aiController.getMockInterviewQuestions);
router.get('/revision-suggestions', aiController.getRevisionSuggestions);
router.post('/resume-jd-compare', aiController.compareResumeJD);

export default router;
