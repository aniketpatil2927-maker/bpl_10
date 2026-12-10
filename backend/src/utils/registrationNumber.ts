import type { PoolConnection, RowDataPacket } from 'mysql2/promise';

/**
 * Generates a concurrency-safe sequential registration number inside an active MySQL transaction.
 * Format: BPL10-000001
 */
export async function generateNextRegistrationNumber(
  conn: PoolConnection,
  seasonKey = 10
): Promise<string> {
  await conn.query(
    `INSERT INTO registration_sequences (seq_year, last_seq)
     VALUES (?, 0)
     ON DUPLICATE KEY UPDATE seq_year = seq_year`,
    [seasonKey]
  );

  const [rows] = await conn.query<RowDataPacket[]>(
    `SELECT last_seq FROM registration_sequences WHERE seq_year = ? FOR UPDATE`,
    [seasonKey]
  );

  const currentSeq = Number(rows[0]?.last_seq ?? 0);
  const nextSeq = currentSeq + 1;

  await conn.query(
    `UPDATE registration_sequences SET last_seq = ? WHERE seq_year = ?`,
    [nextSeq, seasonKey]
  );

  const padded = String(nextSeq).padStart(6, '0');
  return `BPL10-${padded}`;
}
