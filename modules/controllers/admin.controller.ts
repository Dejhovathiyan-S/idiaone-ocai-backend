import { Request, Response } from 'express';
import * as adminService from '../services/admin.service';
import * as awardService from '../services/award.service';
import { sendSuccess } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export const getDashboard = asyncHandler(async (_req: Request, res: Response) => {
  const stats = await adminService.getDashboardStats();
  return sendSuccess(res, 200, 'Admin dashboard statistics fetched successfully.', stats);
});

export const getNominations = asyncHandler(async (req: Request, res: Response) => {
  const { search, status, awardCategory, ageGroup, page, limit } = req.query as Record<
    string,
    string | undefined
  >;

  const result = await adminService.listAllNominations({
    search,
    status: status as adminService.AdminNominationsFilter['status'],
    awardCategory,
    ageGroup: ageGroup as adminService.AdminNominationsFilter['ageGroup'],
    page: page ? Number(page) : 1,
    limit: limit ? Number(limit) : 10,
  });

  return sendSuccess(
    res,
    200,
    'Nominations fetched successfully.',
    result.nominations,
    result.meta
  );
});

export const updateNominationStatus = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, adminRemarks, juryScore } = req.body;

  const updated = await adminService.updateNominationStatus(
    id,
    status,
    adminRemarks || '',
    req.user!.userId,
    juryScore
  );

  return sendSuccess(
    res,
    200,
    `Nomination ${updated.nominationId} updated to ${updated.status}.`,
    updated
  );
});

export const exportNominationsCsv = asyncHandler(async (req: Request, res: Response) => {
  const { search, status, awardCategory, ageGroup } = req.query as Record<
    string,
    string | undefined
  >;

  const csvContent = await adminService.exportNominationsCsv({
    search,
    status: status as adminService.AdminNominationsFilter['status'],
    awardCategory,
    ageGroup: ageGroup as adminService.AdminNominationsFilter['ageGroup'],
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="ocai-awards-2026-nominations.csv"'
  );
  return res.status(200).send(csvContent);
});

export const createAwardCategory = asyncHandler(async (req: Request, res: Response) => {
  const award = await awardService.createAward(req.body, req.user!.userId);
  return sendSuccess(res, 201, 'Award category created successfully.', award);
});

export const updateAwardCategory = asyncHandler(async (req: Request, res: Response) => {
  const award = await awardService.updateAward(req.params.id, req.body);
  return sendSuccess(res, 200, 'Award category updated successfully.', award);
});

export const getUsers = asyncHandler(async (req: Request, res: Response) => {
  const { search, role, page, limit } = req.query as Record<string, string | undefined>;

  const result = await adminService.listAllUsers({
    search,
    role: role as adminService.AdminUsersFilter['role'],
    page: page ? Number(page) : 1,
    limit: limit ? Number(limit) : 10,
  });

  return sendSuccess(res, 200, 'Users fetched successfully.', result.users, result.meta);
});

export const getUserDetails = asyncHandler(async (req: Request, res: Response) => {
  const result = await adminService.getUserWithNominations(req.params.id);
  return sendSuccess(res, 200, 'User details fetched successfully.', result);
});
