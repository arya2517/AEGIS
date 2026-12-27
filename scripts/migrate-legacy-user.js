/**
 * Transfer local legacy default-user data to an existing AEGIS account.
 * Usage: node scripts/migrate-legacy-user.js <target_user_id_or_username>
 */

const fs = require('fs');
const path = require('path');
const projectRoot = path.resolve(__dirname, '..');
const backendDirectory = path.join(projectRoot, 'backend');
require(require.resolve('dotenv', { paths: [backendDirectory] })).config({
  path: path.join(backendDirectory, '.env')
});

const { initialize, close, saveToDisk } = require('../backend/src/database/connection');
const { transferLegacyUserData } = require('../backend/src/database/migration');

const targetIdentifier = process.argv[2];

function readSingleRow(database, sql, values) {
  const statement = database.prepare(sql);
  try {
    statement.bind(values);
    return statement.step() ? statement.getAsObject() : null;
  } finally {
    statement.free();
  }
}

async function main() {
  if (!targetIdentifier || process.argv.length > 3) {
    throw new Error('Usage: node scripts/migrate-legacy-user.js <target_user_id_or_username>');
  }

  const configuredPath = process.env.DB_PATH;
  const databasePath = configuredPath
    ? (path.isAbsolute(configuredPath) ? configuredPath : path.resolve(projectRoot, configuredPath))
    : path.join(projectRoot, 'database', 'aegis.sqlite');
  process.env.DB_PATH = databasePath;
  if (!fs.existsSync(databasePath)) {
    throw new Error(`Database not found at ${databasePath}. Start AEGIS once to initialize it.`);
  }

  const database = await initialize();
  if (!database) throw new Error('AEGIS database could not be initialized.');

  try {
    const user = readSingleRow(
      database,
      'SELECT id, username, email, role FROM users WHERE id = ? OR username = ?',
      [targetIdentifier, targetIdentifier]
    );
    if (!user) throw new Error(`Target user "${targetIdentifier}" was not found.`);
    if (user.id === 'default-user') throw new Error('Choose an established account other than the default user.');

    const results = transferLegacyUserData(database, user.id);
    saveToDisk(databasePath);

    console.log(`Transferred legacy default-user data to ${user.username} (${user.id}):`);
    for (const [table, count] of Object.entries(results)) {
      console.log(`  ${table}: ${count}`);
    }
  } finally {
    close();
  }
}

main().catch((error) => {
  console.error(`Legacy data transfer failed: ${error.message}`);
  process.exitCode = 1;
});
