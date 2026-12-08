import { Request, Response } from 'express';
import * as nominationService from '../services/nomination.service';
import { sendSuccess } from '../../utils/apiResponse';
import { asyncHandler } from '../../utils/asyncHandler';

export const submitNomination = asyncHandler(async (req: Request, res: Response) => {
  const result = await nominationService.createNomination(req.user!.userId, req.body);
  return sendSuccess(
    res,
    201,
    `Nomination submitted successfully (${result.nomination.nominationId}).`,
    result.nomination,
    { slots: result.slots }
  );
});

export const getMyNominations = asyncHandler(async (req: Request, res: Response) => {
  const result = await nominationService.getMyNominations(req.user!.userId);
  return sendSuccess(
    res,
    200,
    'Your nominations fetched successfully.',
    result.nominations,
    {
      total: result.nominations.length,
      slots: result.slots,
    }
  );
});

export const verifyNomination = asyncHandler(async (req: Request, res: Response) => {
  const verified = await nominationService.verifyNominationPublic(req.params.nominationId);
  return sendSuccess(res, 200, 'Nomination credential verified.', verified);
});

export const getPulse = asyncHandler(async (_req: Request, res: Response) => {
  const pulse = await nominationService.getNominationPulse();
  return sendSuccess(res, 200, 'Live nomination pulse fetched successfully.', pulse);
});
