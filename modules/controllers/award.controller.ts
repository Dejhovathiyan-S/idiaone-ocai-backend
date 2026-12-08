import { Request, Response } from 'express';
import * as awardService from '../services/award.service';
import { sendSuccess } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export const getAwards = asyncHandler(async (req: Request, res: Response) => {
  const { search, active, badge, page, limit } = req.query as {
    search?: string;
    active?: 'true' | 'false' | 'all';
    badge?: string;
    page?: number;
    limit?: number;
  };

  const result = await awardService.listAwards({
    search,
    active,
    badge,
    page: page ? Number(page) : 1,
    limit: limit ? Number(limit) : 20,
  });

  return sendSuccess(
    res,
    200,
    'Award categories fetched successfully.',
    result.awards,
    result.meta
  );
});
