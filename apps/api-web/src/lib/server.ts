import { createDataLayer } from './data';
import { db } from './db';

// Production data layer bound to the Neon connection. Route handlers import
// `data` from here; they must never import `db` directly (mitigation R1).
export const data = createDataLayer(db);
