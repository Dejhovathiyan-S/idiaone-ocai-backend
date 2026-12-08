import { Router } from 'express';
import * as nominationController from '../controllers/nomination.controller';
import { authenticate } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import {
  createNominationSchema,
  verifyNominationParamSchema,
} from '../validators/nomination.validator';

const router = Router();

// Public verification & anonymized pulse endpoints
router.get('/pulse', nominationController.getPulse);
router.get(
  '/verify/:nominationId',
  validate(verifyNominationParamSchema),
  nominationController.verifyNomination
);

// Protected customer nomination routes
router.use(authenticate);

router.post('/', validate(createNominationSchema), nominationController.submitNomination);
router.get('/me', nominationController.getMyNominations);

export default router;
