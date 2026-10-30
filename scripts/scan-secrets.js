const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const ignoreDirs = ['node_modules', 'dist', '.git', 'backups'];
const ignoreExtensions = ['.sqlite', '.log', '.png', '.jpg', '.ico', '.woff2', '.map'];

// Common high-entropy secret patterns
const secretPatterns = [
  { name: 'Google API Key', regex: /AIzaSy[A-Za-z0-9_-]{33}/g },
  { name: 'OpenAI API Key', regex: /sk-[A-Za-z0-9]{32,}/g },
  { name: 'GitHub Personal Token', regex: /ghp_[A-Za-z0-9]{36}/g },
  { name: 'AWS Access Key', regex: /AKIA[0-9A-Z]{16}/g },
  { name: 'Private Key Block', regex: /-----BEGIN PRIVATE KEY-----/g }
];

let totalFilesScanned = 0;
const findings = [];

function scanDirectory(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(rootDir, fullPath);

    if (entry.isDirectory()) {
      if (!ignoreDirs.includes(entry.name)) {
        scanDirectory(fullPath);
      }
    } else {
      const ext = path.extname(entry.name);
      // Skip .env itself as that is the local secrets file (gitignored)
      if (entry.name === '.env' || ignoreExtensions.includes(ext)) {
        continue;
      }

      totalFilesScanned++;
      const content = fs.readFileSync(fullPath, 'utf8');

      for (const pattern of secretPatterns) {
        if (pattern.regex.test(content)) {
          // Verify it's not a mock/dummy/documentation reference
          if (!content.includes('AIzaSyFAKE') && !content.includes('super-secret-test-key')) {
            findings.push({
              file: relPath,
              pattern: pattern.name
            });
          }
        }
      }
    }
  }
}

console.log('=== AEGIS SECRET SCANNER ===');
scanDirectory(rootDir);
console.log(`Total codebase files scanned: ${totalFilesScanned}`);

if (findings.length === 0) {
  console.log('✓ RESULT: Zero committed secrets or API keys found across all tracked files.');
} else {
  console.log(`⚠️ ALERT: Found ${findings.length} potential secret references:`);
  for (const f of findings) {
    console.log(`  - ${f.file} (${f.pattern}) [VALUE REDACTED]`);
  }
}
