import { apiClient } from './client';

export async function analyzeImage(image, prompt, mode = 'general') {
  const res = await apiClient.post('/api/v1/vision/analyze', { image, prompt, mode });
  return res.data;
}

export async function extractTextFromImage(image, prompt) {
  const res = await apiClient.post('/api/v1/vision/ocr', { image, prompt });
  return res.data;
}

export async function analyzeRarArchive(archive) {
  const res = await apiClient.post('/api/v1/files/analyze-rar', { archive });
  return res.data;
}
