const { success, error } = require('../utils/response');
const archiveService = require('../services/archive.service');

const analyzeRar = async (req, res, next) => {
  try {
    const { archive } = req.body || {};
    if (typeof archive !== 'string' || !archive) {
      return error(res, 'ARCHIVE_REQUIRED', 'A RAR archive is required.', 400);
    }
    const encoded = archive.includes(',') ? archive.slice(archive.indexOf(',') + 1) : archive;
    if (encoded.length > 7 * 1024 * 1024) {
      return error(res, 'ARCHIVE_TOO_LARGE', 'RAR archives must be 5 MB or smaller.', 413);
    }
    const archiveBuffer = Buffer.from(encoded, 'base64');
    if (archiveBuffer.subarray(0, 4).toString('ascii') !== 'Rar!') {
      return error(res, 'INVALID_ARCHIVE', 'The selected file is not a valid RAR archive.', 400);
    }
    const contents = await archiveService.readRarText(archiveBuffer);
    success(res, { contents });
  } catch (err) {
    if (err.message?.includes('RAR') || err.message?.includes('readable text')) {
      return error(res, 'ARCHIVE_ANALYSIS_FAILED', err.message, 422);
    }
    next(err);
  }
};

module.exports = { analyzeRar };
