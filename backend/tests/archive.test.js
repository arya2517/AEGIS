const request = require('supertest');

jest.mock('../src/services/archive.service', () => ({
  readRarText: jest.fn()
}));

const archiveService = require('../src/services/archive.service');
const app = require('../src/app');

const fixtureArchive = Buffer.from('Rar!test-fixture').toString('base64');

describe('RAR archive analysis API', () => {
  beforeEach(() => {
    archiveService.readRarText.mockReset();
    archiveService.readRarText.mockResolvedValue('--- notes.txt ---\narchive contents');
  });

  it('rejects a missing archive', async () => {
    const response = await request(app).post('/api/v1/files/analyze-rar').send({});

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('ARCHIVE_REQUIRED');
    expect(archiveService.readRarText).not.toHaveBeenCalled();
  });

  it('rejects a non-RAR payload before invoking the archive reader', async () => {
    const response = await request(app)
      .post('/api/v1/files/analyze-rar')
      .send({ archive: Buffer.from('not a rar archive').toString('base64') });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_ARCHIVE');
    expect(archiveService.readRarText).not.toHaveBeenCalled();
  });

  it('rejects encoded archives larger than the endpoint limit', async () => {
    const response = await request(app)
      .post('/api/v1/files/analyze-rar')
      .send({ archive: 'A'.repeat(7 * 1024 * 1024 + 1) });

    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe('ARCHIVE_TOO_LARGE');
    expect(archiveService.readRarText).not.toHaveBeenCalled();
  });

  it('passes decoded RAR bytes to the archive reader and returns extracted text', async () => {
    const response = await request(app)
      .post('/api/v1/files/analyze-rar')
      .send({ archive: `data:application/vnd.rar;base64,${fixtureArchive}` });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.contents).toContain('archive contents');
    expect(archiveService.readRarText).toHaveBeenCalledWith(Buffer.from('Rar!test-fixture'));
  });

  it('returns a handled analysis error when WinRAR is unavailable or the archive has no readable text', async () => {
    archiveService.readRarText.mockRejectedValueOnce(new Error('RAR analysis requires WinRAR to be installed.'));

    const response = await request(app)
      .post('/api/v1/files/analyze-rar')
      .send({ archive: fixtureArchive });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('ARCHIVE_ANALYSIS_FAILED');
    expect(response.body.error.message).toMatch(/WinRAR/);
  });

  it('requires authentication when API key protection is enabled', async () => {
    const previousApiKey = process.env.AEGIS_API_KEY;
    process.env.AEGIS_API_KEY = 'archive-test-key';
    try {
      const response = await request(app)
        .post('/api/v1/files/analyze-rar')
        .send({ archive: fixtureArchive });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
      expect(archiveService.readRarText).not.toHaveBeenCalled();
    } finally {
      if (previousApiKey === undefined) delete process.env.AEGIS_API_KEY;
      else process.env.AEGIS_API_KEY = previousApiKey;
    }
  });
});
