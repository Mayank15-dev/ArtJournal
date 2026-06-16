import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { schema } from '@artjournal/shared/db';

// Neon serverless HTTP driver: stateless, no pooled TCP — ideal for Vercel
// Functions and avoids connection exhaustion (mitigation R4).
const sql = neon(process.env.DATABASE_URL!);

export const db = drizzle(sql, { schema });
export { schema };
