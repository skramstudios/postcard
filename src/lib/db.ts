// Reservations in Postgres. The schema is created on first use, so there is no migration step.
import pg from 'pg';
import { settings } from './config';
import { validateStay, type Stay, type StayCheck } from './booking';

export interface Trip extends Stay {
  id: number;
  destination: string;
  resort: string;
  nights: number;
  createdAt: Date;
}

let pool: pg.Pool | undefined;
let ready: Promise<void> | undefined;

function db(): pg.Pool {
  pool ??= new pg.Pool({ connectionString: settings().databaseUrl, max: 5 });
  return pool;
}

function ensureSchema(): Promise<void> {
  ready ??= db()
    .query(
      `CREATE TABLE IF NOT EXISTS reservations (
         id          serial PRIMARY KEY,
         traveller   text NOT NULL,
         destination text NOT NULL,
         resort      text NOT NULL,
         check_in    date NOT NULL,
         check_out   date NOT NULL,
         created_at  timestamptz NOT NULL DEFAULT now(),
         CHECK (check_out > check_in)
       )`,
    )
    .then(() => undefined)
    .catch((err) => {
      ready = undefined;
      throw err;
    });
  return ready;
}

const rowToTrip = (r: Record<string, unknown>): Trip => ({
  id: r.id as number,
  destination: r.destination as string,
  resort: r.resort as string,
  checkIn: r.check_in as string,
  checkOut: r.check_out as string,
  nights: r.nights as number,
  createdAt: r.created_at as Date,
});

const SELECT = `SELECT id, destination, resort, to_char(check_in, 'YYYY-MM-DD') AS check_in,
  to_char(check_out, 'YYYY-MM-DD') AS check_out, (check_out - check_in) AS nights, created_at FROM reservations`;

export async function listTrips(traveller: string): Promise<Trip[]> {
  await ensureSchema();
  const { rows } = await db().query(`${SELECT} WHERE traveller = $1 ORDER BY check_in, id`, [traveller]);
  return rows.map(rowToTrip);
}

/** Validates against the traveller's own stays and inserts, serialised per traveller so two requests cannot both pass. */
export async function holdStay(
  traveller: string,
  destination: string,
  resort: string,
  input: { checkIn: string; checkOut: string },
  today: string,
): Promise<StayCheck> {
  await ensureSchema();
  const client = await db().connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [traveller]);
    const existing = await client.query(
      `SELECT to_char(check_in, 'YYYY-MM-DD') AS "checkIn", to_char(check_out, 'YYYY-MM-DD') AS "checkOut" FROM reservations WHERE traveller = $1`,
      [traveller],
    );
    const check = validateStay(input, today, existing.rows as Stay[]);
    if (check.ok) {
      await client.query(
        'INSERT INTO reservations (traveller, destination, resort, check_in, check_out) VALUES ($1, $2, $3, $4, $5)',
        [traveller, destination, resort, check.stay.checkIn, check.stay.checkOut],
      );
    }
    await client.query('COMMIT');
    return check;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

export async function cancelTrip(traveller: string, id: number): Promise<void> {
  await ensureSchema();
  await db().query('DELETE FROM reservations WHERE id = $1 AND traveller = $2', [id, traveller]);
}
