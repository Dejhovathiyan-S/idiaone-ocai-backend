import type { Request, Response } from 'express';
import app from '../app';
import { connectDatabase } from '../config/database';
import { env } from '../config/env';

export default async function handler(req: Request, res: Response): Promise<void> {
  await connectDatabase(env.mongodbUri);
  app(req, res);
}
