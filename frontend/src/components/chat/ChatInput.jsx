import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useVoice } from '../../hooks/useVoice';
import { useAuth } from '../../hooks/useAuth';

export default function ChatInput({ onSend, disabled }) {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const { user } = useAuth();
  const { isListening, isProcessing, isSupported, voiceProfileReady, startListening, stopListening } = useVoice(setText, { userId: user?.id });

  const handleSend = () => {
    if ((text.trim() || file) && !disabled) {
      onSend(text.trim(), file);
      setText('');
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (textareaRef.current) textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleVoiceToggle = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  return (
    <div className="chat-input-container">
      {file && (
        <div className="chat-attachment-chip">
          <span aria-hidden="true">📎</span>
          <span className="chat-attachment-name" title={file.name}>{file.name}</span>
          <button type="button" onClick={() => { setFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }} aria-label={`Remove ${file.name}`} disabled={disabled}>×</button>
        </div>
      )}
      <input
        ref={fileInputRef}
        className="chat-file-input"
        type="file"
        accept="image/*,.pdf,.txt,.md,.csv,.json,.log,.js,.jsx,.ts,.tsx,.py,.html,.css,.xml,.yaml,.yml,.zip,.rar"
        onChange={(event) => setFile(event.target.files?.[0] || null)}
        aria-label="Choose a file to analyze"
        disabled={disabled}
      />
      <div className="chat-input-wrapper">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = `${Math.min(e.target.scrollHeight, 180)}px`;
          }}
          onKeyDown={handleKeyDown}
          placeholder="Message AEGIS..."
          aria-label="Message AEGIS"
          disabled={disabled || isListening || isProcessing}
          rows={1}
        />
        <div className="chat-input-actions">
          <button
            className="btn-attach"
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled}
            title="Attach a photo, document, or archive"
            aria-label="Attach a file"
          >
            ＋
          </button>
          <button
            className={`btn-voice ${isListening ? 'listening' : ''}`}
            onClick={handleVoiceToggle}
            disabled={!isSupported || disabled || isProcessing}
            title={!voiceProfileReady ? 'Enroll your voice on the Voice page first' : isListening ? 'Finish recording and check your voice' : 'Record voice locally'}
          >
            {isProcessing ? '…' : isListening ? '⏹' : '🎙'}
          </button>
          <button className="btn-send" onClick={handleSend} disabled={(!text.trim() && !file) || disabled || isListening || isProcessing}>
            Send
          </button>
        </div>
      </div>
      {!voiceProfileReady && (
        <Link className="voice-enrollment-link" to="/voice">Enroll your voice to use voice input</Link>
      )}
    </div>
  );
}
