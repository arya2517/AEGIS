const SPEAKER_MODEL = 'Xenova/wavlm-base-plus-sv';
const TRANSCRIPTION_MODEL = 'onnx-community/whisper-tiny.en';
const VOICE_PROFILE_PREFIX = 'aegis.voice-profile.v1:';

let speakerModelPromise;
let transcriptionPipelinePromise;
let transformersPromise;

async function getTransformers() {
  if (!transformersPromise) {
    transformersPromise = import('@huggingface/transformers').then((transformers) => {
      transformers.env.allowLocalModels = false;
      transformers.env.useBrowserCache = true;
      return transformers;
    }).catch((error) => {
      transformersPromise = null;
      throw error;
    });
  }
  return transformersPromise;
}

function forwardProgress(onProgress, stage) {
  return (progress) => {
    if (typeof progress?.progress === 'number') {
      onProgress?.({ stage, percent: Math.round(progress.progress) });
    } else if (progress?.status) {
      onProgress?.({ stage, message: progress.status });
    }
  };
}

async function getSpeakerModel(onProgress) {
  if (!speakerModelPromise) {
    speakerModelPromise = getTransformers().then(({ AutoModel, AutoProcessor }) => Promise.all([
      AutoProcessor.from_pretrained(SPEAKER_MODEL, { progress_callback: forwardProgress(onProgress, 'speaker') }),
      AutoModel.from_pretrained(SPEAKER_MODEL, {
        dtype: 'q8',
        progress_callback: forwardProgress(onProgress, 'speaker')
      })
    ])).then(([processor, model]) => ({ processor, model })).catch((error) => {
      speakerModelPromise = null;
      throw error;
    });
  }
  return speakerModelPromise;
}

async function getTranscriber(onProgress) {
  if (!transcriptionPipelinePromise) {
    transcriptionPipelinePromise = getTransformers().then(({ pipeline: createPipeline }) => createPipeline(
      'automatic-speech-recognition',
      TRANSCRIPTION_MODEL,
      { dtype: 'q8', progress_callback: forwardProgress(onProgress, 'transcription') }
    )).catch((error) => {
      transcriptionPipelinePromise = null;
      throw error;
    });
  }
  return transcriptionPipelinePromise;
}

function getAudioContext() {
  return window.AudioContext || window.webkitAudioContext;
}

export async function startVoiceRecording(onStatus) {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    throw new Error('This browser does not support local microphone recording.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(stream);
  const chunks = [];

  let resolveRecording;
  let rejectRecording;
  const result = new Promise((resolve, reject) => {
    resolveRecording = resolve;
    rejectRecording = reject;
  });

  recorder.ondataavailable = (event) => {
    if (event.data?.size) chunks.push(event.data);
  };
  recorder.onerror = () => {
    stream.getTracks().forEach((track) => track.stop());
    rejectRecording(new Error('Microphone recording failed. Please try again.'));
  };
  recorder.onstop = () => {
    stream.getTracks().forEach((track) => track.stop());
    const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
    if (blob.size < 8000) {
      rejectRecording(new Error('I did not get enough audio. Please speak clearly for at least two seconds.'));
      return;
    }
    onStatus?.('Processing the sample locally…');
    resolveRecording(blob);
  };

  recorder.start();
  onStatus?.('Listening… select the microphone button again when you finish.');
  return {
    result,
    stop: () => {
      if (recorder.state !== 'inactive') recorder.stop();
    },
    cancel: () => {
      if (recorder.state !== 'inactive') recorder.stop();
      stream.getTracks().forEach((track) => track.stop());
    }
  };
}

export async function captureVoiceSample(durationMs = 4500, onStatus) {
  const recording = await startVoiceRecording(onStatus);
  const timer = window.setTimeout(() => recording.stop(), durationMs);
  try {
    return await recording.result;
  } finally {
    window.clearTimeout(timer);
  }
}

async function to16kMono(blob) {
  const AudioContextClass = getAudioContext();
  if (!AudioContextClass) throw new Error('Web Audio is not supported by this browser.');

  const decodeContext = new AudioContextClass();
  try {
    const buffer = await decodeContext.decodeAudioData(await blob.arrayBuffer());
    const frameCount = Math.ceil(buffer.duration * 16000);
    const OfflineContextClass = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineContextClass) throw new Error('Audio resampling is not supported by this browser.');
    const offline = new OfflineContextClass(1, frameCount, 16000);
    const source = offline.createBufferSource();
    source.buffer = buffer;
    source.connect(offline.destination);
    source.start();
    const resampled = await offline.startRendering();
    return resampled.getChannelData(0);
  } finally {
    await decodeContext.close().catch(() => {});
  }
}

export async function createVoiceEmbedding(blob, onProgress) {
  const [audio, { processor, model }] = await Promise.all([
    to16kMono(blob),
    getSpeakerModel(onProgress)
  ]);
  if (audio.length < 16000) throw new Error('Please record at least one second of clear speech.');

  const inputs = await processor(audio);
  const output = await model(inputs);
  const embedding = Array.from(output.embeddings.data);
  const magnitude = Math.sqrt(embedding.reduce((sum, value) => sum + value * value, 0));
  if (!magnitude) throw new Error('The voice sample could not be processed. Please record it again.');
  return embedding.map((value) => value / magnitude);
}

export function averageVoiceEmbeddings(embeddings) {
  if (!Array.isArray(embeddings) || !embeddings.length) throw new Error('Record at least one voice sample.');
  const dimensions = embeddings[0]?.length;
  if (!dimensions || embeddings.some((embedding) => (
    !Array.isArray(embedding) || embedding.length !== dimensions || embedding.some((value) => !Number.isFinite(value))
  ))) {
    throw new Error('Voice samples are inconsistent. Please record them again.');
  }
  const average = embeddings[0].map((_, index) => (
    embeddings.reduce((sum, embedding) => sum + embedding[index], 0) / embeddings.length
  ));
  const magnitude = Math.sqrt(average.reduce((sum, value) => sum + value * value, 0));
  if (!Number.isFinite(magnitude) || magnitude === 0) {
    throw new Error('Voice samples could not be combined. Please record them again.');
  }
  return average.map((value) => value / magnitude);
}

export function getVoiceProfile(userId) {
  if (!userId || typeof localStorage === 'undefined') return null;
  try {
    return JSON.parse(localStorage.getItem(`${VOICE_PROFILE_PREFIX}${userId}`) || 'null');
  } catch {
    return null;
  }
}

export function saveVoiceProfile(userId, embedding) {
  if (!userId || typeof localStorage === 'undefined') throw new Error('Sign in before enrolling a voice.');
  localStorage.setItem(`${VOICE_PROFILE_PREFIX}${userId}`, JSON.stringify({
    version: 1,
    embedding,
    enrolledAt: new Date().toISOString()
  }));
  window.dispatchEvent(new CustomEvent('aegis:voice-profile-change', { detail: { userId, hasProfile: true } }));
}

export function deleteVoiceProfile(userId) {
  if (userId && typeof localStorage !== 'undefined') {
    localStorage.removeItem(`${VOICE_PROFILE_PREFIX}${userId}`);
    window.dispatchEvent(new CustomEvent('aegis:voice-profile-change', { detail: { userId, hasProfile: false } }));
  }
}

export function compareVoiceEmbeddings(left, right) {
  if (!left?.length || left.length !== right?.length) return 0;
  if (left.some((value) => !Number.isFinite(value)) || right.some((value) => !Number.isFinite(value))) return 0;
  let dot = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;
  for (let index = 0; index < left.length; index += 1) {
    dot += left[index] * right[index];
    leftMagnitude += left[index] ** 2;
    rightMagnitude += right[index] ** 2;
  }
  const denominator = Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude);
  if (!Number.isFinite(denominator) || denominator === 0) return 0;
  const similarity = dot / denominator;
  return Number.isFinite(similarity) ? similarity : 0;
}

export async function transcribeVoiceSample(blob, onProgress) {
  const [audio, transcriber] = await Promise.all([to16kMono(blob), getTranscriber(onProgress)]);
  const result = await transcriber(audio, { sampling_rate: 16000 });
  return result.text?.trim() || '';
}

export const VOICE_MATCH_THRESHOLD = 0.8;
