import { Router } from 'express';
import type { GetPayBands } from '../application/get-pay-bands.js';
import type { GetPayGroup } from '../application/get-pay-group.js';
import {
  payBandsQuery,
  payGroupQuery,
  toPayBandsResponse,
  toPayGroupDetailResponse,
} from './pay-band-schemas.js';

export interface PayBandUseCases {
  getPayBands: GetPayBands;
  getPayGroup: GetPayGroup;
}

export function payBandRoutes({ getPayBands, getPayGroup }: PayBandUseCases) {
  const router = Router();

  router.get('/', async (req, res) => {
    payBandsQuery.parse(req.query);
    res.json(toPayBandsResponse(await getPayBands.execute()));
  });

  router.get('/group', async (req, res) => {
    const { country, jobTitle } = payGroupQuery.parse(req.query);

    res.json(toPayGroupDetailResponse(await getPayGroup.execute(country, jobTitle)));
  });

  return router;
}
