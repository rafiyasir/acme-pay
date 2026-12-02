import { Router } from 'express';
import type { GetPayBands } from '../application/get-pay-bands.js';
import type { GetPayGroup } from '../application/get-pay-group.js';
import { cacheFor } from './middleware/cache-control.js';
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

// The figures change only when someone saves an employee, so a minute old is fine for the screen.
const keepForAMinute = cacheFor(60, 600);

export function payBandRoutes({ getPayBands, getPayGroup }: PayBandUseCases) {
  const router = Router();

  router.get('/', keepForAMinute, async (req, res) => {
    payBandsQuery.parse(req.query);
    res.json(toPayBandsResponse(await getPayBands.execute()));
  });

  router.get('/group', keepForAMinute, async (req, res) => {
    const { country, jobTitle } = payGroupQuery.parse(req.query);

    res.json(toPayGroupDetailResponse(await getPayGroup.execute(country, jobTitle)));
  });

  return router;
}
