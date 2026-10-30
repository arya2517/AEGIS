import React, { useState, useRef } from 'react';
import { analyzeImage, extractTextFromImage } from '../api/vision.api';

export default function VisionPage() {
  const [image, setImage] = useState(null);
  const [question, setQuestion] = useState('');
  const [analysisMode, setAnalysisMode] = useState('general');
  const [analysisResult, setAnalysisResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const videoRef = useRef(null);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setImage(ev.target.result);
        setAnalysisResult(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setIsCameraActive(true);
      setCameraError(null);
    } catch (err) {
      setCameraError(err?.message || 'Camera not available or permission denied.');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(t => t.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const captureFrame = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      setImage(canvas.toDataURL('image/jpeg'));
      setAnalysisResult(null);
      setError(null);
      stopCamera();
    }
  };

  const handleSubmit = async (overridePrompt = null, overrideMode = null) => {
    if (!image) {
      setError('Please upload an image or capture a frame first.');
      return;
    }

    const promptToSend = overridePrompt || question || 'Describe what you see in this image in detail.';
    const modeToSend = overrideMode || analysisMode;

    setIsLoading(true);
    setError(null);

    try {
      let data;
      if (modeToSend === 'ocr') {
        data = await extractTextFromImage(image, promptToSend);
      } else {
        data = await analyzeImage(image, promptToSend, modeToSend);
      }
      setAnalysisResult(data);
    } catch (err) {
      setError(err.message || 'Failed to analyze image. Please verify your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const setPreset = (presetQuestion, mode = 'general') => {
    setQuestion(presetQuestion);
    setAnalysisMode(mode);
    if (image) {
      handleSubmit(presetQuestion, mode);
    }
  };

  const clearImage = () => {
    setImage(null);
    setAnalysisResult(null);
    setError(null);
    stopCamera();
  };

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Vision & Computer Vision</h2>
      <p style={{ color: '#ccc' }}>
        AEGIS visual intelligence powered by multimodal AI. Upload any image or use your camera for analysis, OCR, and diagram comprehension.
      </p>

      {/* Preset Quick Actions */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        <button
          onClick={() => setPreset('Describe what is in this image in detail.', 'general')}
          style={{ backgroundColor: '#1e1f2a', color: '#3cff9b', padding: '0.4rem 0.8rem', border: '1px solid #2e2f3d', borderRadius: '16px', fontSize: '0.85rem', cursor: 'pointer' }}
        >
          🔍 Describe Scene
        </button>
        <button
          onClick={() => setPreset('Extract and transcribe all text from this image.', 'ocr')}
          style={{ backgroundColor: '#1e1f2a', color: '#7c3cff', padding: '0.4rem 0.8rem', border: '1px solid #2e2f3d', borderRadius: '16px', fontSize: '0.85rem', cursor: 'pointer' }}
        >
          📄 Extract Text (OCR)
        </button>
        <button
          onClick={() => setPreset('Analyze any code, UI components, or diagrams visible in this screenshot.', 'code')}
          style={{ backgroundColor: '#1e1f2a', color: '#3ca8ff', padding: '0.4rem 0.8rem', border: '1px solid #2e2f3d', borderRadius: '16px', fontSize: '0.85rem', cursor: 'pointer' }}
        >
          💻 Extract Code / Diagram
        </button>
        <button
          onClick={() => setPreset('List and categorize all physical objects visible in this frame.', 'general')}
          style={{ backgroundColor: '#1e1f2a', color: '#ffb33c', padding: '0.4rem 0.8rem', border: '1px solid #2e2f3d', borderRadius: '16px', fontSize: '0.85rem', cursor: 'pointer' }}
        >
          📦 Object Detection
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
        {/* Left Column: Image Source */}
        <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.5rem', borderRadius: '8px' }}>
          <h3 style={{ marginTop: 0 }}>Input Source</h3>
          
          <div style={{ margin: '1rem 0' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: '#aaa' }}>
              Select file from computer:
            </label>
            <input type="file" accept="image/*" onChange={handleFileUpload} style={{ color: 'white', width: '100%' }} />
          </div>

          <div style={{ margin: '1.5rem 0', padding: '1rem', border: '1px solid #1e1f2a', borderRadius: '8px', backgroundColor: '#0b0c10' }}>
            <h4 style={{ margin: '0 0 0.75rem 0' }}>Live Camera Feed</h4>
            {!isCameraActive ? (
              <button 
                onClick={startCamera}
                style={{ backgroundColor: '#1e1f2a', color: 'white', padding: '0.5rem 1rem', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
              >
                📷 Start Camera
              </button>
            ) : (
              <div>
                <video ref={videoRef} autoPlay playsInline style={{ width: '100%', borderRadius: '4px', border: '1px solid #7c3cff' }} />
                <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem' }}>
                  <button 
                    onClick={captureFrame}
                    style={{ backgroundColor: '#7c3cff', color: 'white', padding: '0.5rem 1rem', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                  >
                    📸 Capture Frame
                  </button>
                  <button 
                    onClick={stopCamera}
                    style={{ backgroundColor: '#1e1f2a', color: '#ff5c5c', padding: '0.5rem 1rem', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                  >
                    Stop
                  </button>
                </div>
              </div>
            )}
            {cameraError && <div style={{ color: '#ff3c3c', marginTop: '0.5rem', fontSize: '0.85rem' }}>{cameraError}</div>}
          </div>

          {image && (
            <div style={{ marginTop: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Image Preview:</span>
                <button 
                  onClick={clearImage}
                  style={{ background: 'none', border: 'none', color: '#ff5c5c', cursor: 'pointer', fontSize: '0.8rem' }}
                >
                  Remove
                </button>
              </div>
              <img src={image} alt="Preview" style={{ width: '100%', maxHeight: '280px', objectFit: 'contain', borderRadius: '6px', border: '1px solid #2e2f3d', backgroundColor: '#000' }} />
            </div>
          )}
        </div>

        {/* Right Column: Query & Analysis Result */}
        <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.5rem', borderRadius: '8px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ marginTop: 0 }}>Analysis & AI Query</h3>
          
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: '#aaa' }}>
              Ask a question about this visual:
            </label>
            <input 
              type="text" 
              placeholder="e.g. What is in this image? Or summarize the chart..." 
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit(); }}
              style={{ width: '100%', padding: '0.75rem', backgroundColor: '#08090d', color: 'white', border: '1px solid #1e1f2a', borderRadius: '4px', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
            <button 
              onClick={() => handleSubmit()}
              disabled={isLoading || !image}
              style={{
                backgroundColor: (isLoading || !image) ? '#383a48' : '#7c3cff',
                color: 'white',
                padding: '0.6rem 1.5rem',
                border: 'none',
                borderRadius: '4px',
                cursor: (isLoading || !image) ? 'not-allowed' : 'pointer',
                fontWeight: 'bold',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              {isLoading ? 'Analyzing...' : 'Analyze Image'}
            </button>
          </div>

          {error && (
            <div style={{ backgroundColor: '#2a1313', color: '#ff6b6b', padding: '0.75rem 1rem', borderRadius: '4px', border: '1px solid #ff3c3c', marginBottom: '1rem', fontSize: '0.9rem' }}>
              {error}
            </div>
          )}

          {/* Result Presentation */}
          <div style={{ flex: 1, backgroundColor: '#08090d', border: '1px solid #1e1f2a', borderRadius: '6px', padding: '1rem', minHeight: '200px' }}>
            {isLoading ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#aaa' }}>
                <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>✨</div>
                <div>Processing visual media with AEGIS Vision Engine...</div>
              </div>
            ) : analysisResult ? (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #1e1f2a', paddingBottom: '0.5rem', marginBottom: '1rem', fontSize: '0.8rem', color: '#888' }}>
                  <span>Provider: <strong style={{ color: '#3cff9b' }}>{analysisResult.provider}</strong></span>
                  <span>{analysisResult.timestamp ? new Date(analysisResult.timestamp).toLocaleTimeString() : ''}</span>
                </div>
                <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6', color: '#e0e0e0', fontSize: '0.95rem' }}>
                  {analysisResult.response || analysisResult.text}
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#666', fontSize: '0.9rem' }}>
                Upload or capture an image and click <strong>Analyze Image</strong> to view AI vision results.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
