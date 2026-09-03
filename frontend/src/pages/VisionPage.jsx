import React, { useState, useRef } from 'react';

export default function VisionPage() {
  const [image, setImage] = useState(null);
  const [question, setQuestion] = useState('');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const videoRef = useRef(null);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => setImage(e.target.result);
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
      setCameraError('Camera not available or permission denied.');
    }
  };

  const captureFrame = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      setImage(canvas.toDataURL('image/jpeg'));
    }
  };

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Vision</h2>
      <div style={{ backgroundColor: '#13141a', padding: '1rem', borderLeft: '4px solid #7c3cff', marginBottom: '2rem', borderRadius: '4px' }}>
        <strong>Info:</strong> Vision analysis requires an AI provider with image capabilities. Configure an AI provider in Settings to enable.
      </div>
      
      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '2rem', borderRadius: '8px' }}>
        <h3>Upload Image</h3>
        <div style={{ margin: '1rem 0' }}>
          <input type="file" accept="image/*" onChange={handleFileUpload} style={{ color: 'white' }} />
        </div>
        
        <div style={{ margin: '2rem 0', padding: '1rem', border: '1px solid #1e1f2a', borderRadius: '8px' }}>
          <h4 style={{ marginTop: 0 }}>Camera</h4>
          {!isCameraActive ? (
            <button 
              onClick={startCamera}
              style={{ backgroundColor: '#1e1f2a', color: 'white', padding: '0.5rem 1rem', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
            >
              Start Camera
            </button>
          ) : (
            <div>
              <video ref={videoRef} autoPlay style={{ width: '100%', maxWidth: '400px', borderRadius: '4px' }} />
              <div style={{ marginTop: '1rem' }}>
                <button 
                  onClick={captureFrame}
                  style={{ backgroundColor: '#7c3cff', color: 'white', padding: '0.5rem 1rem', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                  Capture Frame
                </button>
              </div>
            </div>
          )}
          {cameraError && <div style={{ color: '#ff3c3c', marginTop: '1rem' }}>{cameraError}</div>}
        </div>

        {image && (
          <div style={{ marginBottom: '2rem' }}>
            <h4>Preview:</h4>
            <img src={image} alt="Preview" style={{ maxWidth: '100%', maxHeight: '300px', borderRadius: '4px', border: '1px solid #1e1f2a' }} />
          </div>
        )}

        <div style={{ marginTop: '1rem' }}>
          <input 
            type="text" 
            placeholder="Ask a question about this image..." 
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            style={{ width: '100%', padding: '0.75rem', backgroundColor: '#08090d', color: 'white', border: '1px solid #1e1f2a', borderRadius: '4px' }}
          />
          <button 
            style={{ backgroundColor: '#7c3cff', color: 'white', padding: '0.5rem 1.5rem', border: 'none', borderRadius: '4px', marginTop: '1rem', cursor: 'pointer' }}
          >
            Submit
          </button>
        </div>
      </div>
    </div>
  );
}
