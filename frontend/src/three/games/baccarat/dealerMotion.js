import { DealerRig } from '../../common/DealerRig.js';
import { dealerTargets } from './choreography.js';
export class DealerMotion extends DealerRig {
  constructor(root) {
    super(root, dealerTargets);
  }
}
