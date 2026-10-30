const aiService = require('./ai.service');
const auditService = require('./audit.service');

class VisionService {
  async analyzeImage(image, prompt = 'Describe what you see in this image in detail.', mode = 'general') {
    if (!image) {
      throw new Error('Image data is required');
    }

    let finalPrompt = prompt;
    if (mode === 'ocr') {
      finalPrompt = prompt || 'Extract all visible text from this image accurately.';
    } else if (mode === 'code') {
      finalPrompt = prompt || 'Detect and extract code, technical syntax, or diagrams shown in this image.';
    }

    const result = await aiService.analyzeImage(image, finalPrompt);

    auditService.logAction({
      action: 'analyze_image',
      module: 'vision',
      resourceType: 'image',
      resourceId: 'media-' + Date.now(),
      result: 'success',
      metadata: { mode, provider: result.provider }
    });

    return result;
  }
}

module.exports = new VisionService();
