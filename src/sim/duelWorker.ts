import { DOW4_UNITS } from '../data/dow4Units';
import { computeAllDuels, type DuelComputationResult } from './dow4Sim';
import type { SimSettings } from '../types/dow4';

export interface DuelWorkerRequest {
  id: number;
  settings: SimSettings;
}

export interface DuelWorkerResponse {
  id: number;
  settings: SimSettings;
  result: DuelComputationResult;
}

self.addEventListener('message', (event: MessageEvent<DuelWorkerRequest>) => {
  const { id, settings } = event.data;
  const result = computeAllDuels(DOW4_UNITS, settings);
  const response: DuelWorkerResponse = { id, settings, result };
  self.postMessage(response);
});
