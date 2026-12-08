import { Router } from 'express';
import * as adminController from '../controllers/admin.controller';
import { authenticate, authorize } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { createAwardSchema, updateAwardSchema } from '../validators/award.validator';
import {
  adminNominationsQuerySchema,
  adminUsersQuerySchema,
  updateNominationStatusSchema,
} from '../validators/nomination.validator';

const router = Router();

router.use(authenticate, authorize('admin'));

// Dashboard, Nomination management, Award CRUD, and User management restricted strictly to Admin
router.get('/dashboard', adminController.getDashboard);
router.get(
  '/nominations',
  validate(adminNominationsQuerySchema),
  adminController.getNominations
);
router.get(
  '/nominations/export',
  validate(adminNominationsQuerySchema),
  adminController.exportNominationsCsv
);
router.patch(
  '/nominations/:id/status',
  validate(updateNominationStatusSchema),
  adminController.updateNominationStatus
);
router.post(
  '/awards',
  validate(createAwardSchema),
  adminController.createAwardCategory
);
router.patch(
  '/awards/:id',
  validate(updateAwardSchema),
  adminController.updateAwardCategory
);
router.get(
  '/users',
  validate(adminUsersQuerySchema),
  adminController.getUsers
);
router.get('/users/:id', adminController.getUserDetails);

export default router;
