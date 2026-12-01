import { Router } from 'express';
import type { GetPayBands } from '../application/get-pay-bands.js';
import { payBandsQuery, toPayBandsResponse } from './pay-band-schemas.js';

export interface PayBandUseCases {
  getPayBands: GetPayBands;
}

export function payBandRoutes({ getPayBands }: PayBandUseCases) {
  const router = Router();

  router.get('/', async (req, res) => {
    payBandsQuery.parse(req.query);
    res.json(toPayBandsResponse(await getPayBands.execute()));
  });

  return router;
}
