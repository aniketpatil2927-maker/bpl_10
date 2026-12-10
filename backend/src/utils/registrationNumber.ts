import type { PoolConnection, RowDataPacket } from 'mysql2/promise';

/**
 * Generates a concurrency-safe sequential registration number inside an active DB transaction.
 * Format: BPL-2027-001
 */
export async function generateNextRegistrationNumber(
  conn: PoolConnection,
  year: number
): Promise<string> {
  await conn.query(
    `INSERT INTO registration_sequences (seq_year, last_seq)
     VALUES (?, 0)
     ON DUPLICATE KEY UPDATE seq_year = seq_year`,
    [year]
  );

  const [rows] = await conn.query<RowDataPacket[]>(
    `SELECT last_seq FROM registration_sequences WHERE seq_year = ? FOR UPDATE`,
    [year]
  );

  const currentSeq = Number(rows[0]?.last_seq ?? 0);
  const nextSeq = currentSeq + 1;

  await conn.query(
    `UPDATE registration_sequences SET last_seq = ? WHERE seq_year = ?`,
    [nextSeq, year]
  );

  const padded = String(nextSeq).padStart(3, '0');
  return `BPL-${year}-${padded}`;
}
