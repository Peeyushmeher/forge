// Strategy strict schema — mirrors Strategy in lib/swarm/types.ts.
// pagePlan[].blockTypes is constrained to the 10 canonical BlockType values.
import { obj, str, strArr, arr, enumStr, type JSONSchema } from './_util';
import { BLOCK_TYPES } from '@/lib/blocks/schema';

export const strategySchema: JSONSchema = obj({
  name: str,
  tagline: str,
  positioning: str,
  audience: str,
  voice: str,
  valueProps: strArr,
  pagePlan: arr(
    obj({
      name: str,
      path: str,
      blockTypes: arr(enumStr(BLOCK_TYPES)),
    }),
  ),
});
