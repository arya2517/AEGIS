import React from 'react';
import ChatPanel from '../components/chat/ChatPanel';

export default function ChatPage() {
  return (
    <div className="page chat-page">
      <div className="page-header">
        <h2>Talk to AEGIS</h2>
      </div>
      <ChatPanel />
    </div>
  );
}
