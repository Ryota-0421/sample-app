import { Pool } from 'pg'

// Create PostgreSQL connection pool
// Remove sslmode from connection string to avoid conflict
// between pg library's sslmode parameter and ssl option
const connectionString = process.env.POSTGRES_URL || process.env.DATABASE_URL
const isLocal = !!process.env.IS_LOCAL
const needsSsl = !isLocal && connectionString?.includes('sslmode=')
const cleanConnectionString = connectionString
  ?.replace(/[?&]sslmode=[^&]*/g, '')
  ?.replace(/\?$/, '')
  ?.replace(/\?&/, '?')

export const pool = new Pool({
  connectionString: cleanConnectionString,
  // Skip CA certificate verification for SSL connections (e.g. RDS self-signed certs)
  ssl: needsSsl ? { rejectUnauthorized: false } : false
})
