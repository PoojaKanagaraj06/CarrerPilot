import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

router.get('/me', protect, (req, res) => {
  return sendSuccess(res, { data: { user: req.user.toSafeJSON() } });
});

export default router;
