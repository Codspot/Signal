import type { DetectiveCase } from '../caseSchema';
import raw from '../../../cases/last_orders/case.json';

/**
 * TEST CASE — "Last Orders".
 *
 * Loads the authored case JSON (cases/last_orders/case.json) so the app has a
 * fully playable, real-art case locally, without needing the backend. The asset
 * fields are bare filenames (e.g. "victim_rehan.jpg") that map to the images in
 * cases/last_orders/assets/ via src/assets/registry.ts.
 *
 * This is bundled ONLY for local testing — remove it from BUNDLED_CASES (and
 * optionally the registry entries) once cases are served from the backend.
 */
const caseLastOrders = raw as unknown as DetectiveCase;

export default caseLastOrders;
