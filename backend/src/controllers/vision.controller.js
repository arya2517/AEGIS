const { success, error } = require('../utils/response');
const visionService = require('../services/vision.service');

const analyzeImage = async (req, res, next) => {
  try {
    const { image, prompt, mode } = req.body || {};
    if (!image) {
      return error(res, 'IMAGE_REQUIRED', 'Image data (base64 or data URL) is required', 400);
    }

    const result = await visionService.analyzeImage(image, prompt, mode);
    success(res, {
      response: result.response,
      provider: result.provider,
      model: result.model || null,
      fallback: result.fallback || false,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    next(err);
  }
};

const extractText = async (req, res, next) => {
  try {
    const { image, prompt } = req.body || {};
    if (!image) {
      return error(res, 'IMAGE_REQUIRED', 'Image data is required', 400);
    }
    const result = await visionService.analyzeImage(image, prompt || 'Extract all visible text from this image', 'ocr');
    success(res, {
      text: result.response,
      provider: result.provider,
      model: result.model || null,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { analyzeImage, extractText };
