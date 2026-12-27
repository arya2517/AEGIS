const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { promisify } = require('util');
const { execFile } = require('child_process');

const execFileAsync = promisify(execFile);
const TEXT_EXTENSIONS = new Set(['txt', 'md', 'csv', 'json', 'log', 'js', 'jsx', 'ts', 'tsx', 'py', 'html', 'css', 'xml', 'yaml', 'yml']);
const MAX_ARCHIVE_BYTES = 5 * 1024 * 1024;
const MAX_EXTRACTED_BYTES = 2 * 1024 * 1024;

function getRarExecutable() {
  const candidates = [
    process.env.WINRAR_PATH,
    process.env.ProgramW6432 && path.join(process.env.ProgramW6432, 'WinRAR', 'Rar.exe'),
    process.env.ProgramFiles && path.join(process.env.ProgramFiles, 'WinRAR', 'Rar.exe'),
    'C:\\Program Files\\WinRAR\\Rar.exe',
    'C:\\Program Files (x86)\\WinRAR\\Rar.exe'
  ].filter(Boolean);
  return candidates.find(candidate => fs.existsSync(candidate));
}

async function readRarText(archiveBuffer) {
  if (!Buffer.isBuffer(archiveBuffer) || archiveBuffer.length === 0 || archiveBuffer.length > MAX_ARCHIVE_BYTES) {
    throw new Error('RAR archives must be between 1 byte and 5 MB.');
  }

  const executable = getRarExecutable();
  if (!executable) throw new Error('RAR analysis requires WinRAR to be installed on this computer.');

  const archivePath = path.join(os.tmpdir(), `aegis-${crypto.randomUUID()}.rar`);
  try {
    fs.writeFileSync(archivePath, archiveBuffer, { flag: 'wx' });
    const listing = await execFileAsync(executable, ['lb', '-inul', '-p-', archivePath], {
      encoding: 'utf8', timeout: 15000, maxBuffer: 256 * 1024, windowsHide: true
    });
    const entries = listing.stdout.split(/\r?\n/)
      .map(entry => entry.trim())
      .filter(entry => entry && !entry.startsWith('-') && !entry.includes('..') && !entry.includes(':'))
      .filter(entry => TEXT_EXTENSIONS.has(path.extname(entry).slice(1).toLowerCase()))
      .slice(0, 20);

    const sections = [];
    let totalBytes = 0;
    for (const entry of entries) {
      try {
        const result = await execFileAsync(executable, ['p', '-inul', '-p-', archivePath, entry], {
          encoding: 'buffer', timeout: 15000, maxBuffer: MAX_EXTRACTED_BYTES + 1, windowsHide: true
        });
        const bytes = result.stdout;
        if (!bytes.length || bytes.includes(0)) continue;
        const remaining = MAX_EXTRACTED_BYTES - totalBytes;
        if (remaining <= 0) break;
        const content = bytes.subarray(0, remaining).toString('utf8');
        if (!content.trim()) continue;
        sections.push(`--- ${entry} ---\n${content}`);
        totalBytes += Buffer.byteLength(content, 'utf8');
      } catch {
        // Skip entries that are too large, encrypted, or unreadable.
      }
    }

    if (!sections.length) throw new Error('No readable text or code files were found in this RAR archive.');
    return sections.join('\n\n');
  } finally {
    fs.rmSync(archivePath, { force: true });
  }
}

module.exports = { readRarText };
