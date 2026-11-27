import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { loadConfig } from '../config/env.js';

async function main() {
  const config = loadConfig();
  if (!config.supabaseUrl || !config.supabaseServiceRoleKey) {
    console.error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Set credentials before running Supabase seed.',
    );
    process.exit(1);
  }

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const seedSqlPath = path.resolve(__dirname, '../../../database/seed/001_demo_seed.sql');
  const seedSql = await fs.readFile(seedSqlPath, 'utf8');

  const client = createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { error } = await client.from('school_settings').select('id').limit(1);
  if (error) {
    console.error('Supabase connection failed:', error.message);
    process.exit(1);
  }

  console.log('Connected to Supabase. Execute SQL migrations and seed via Supabase SQL Editor or CLI:');
  console.log(`Seed SQL path: ${seedSqlPath} (${seedSql.length} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
