import { useEffect, useRef, useState } from 'react';
import { useChat } from '@livekit/components-react';

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function RoomChat({ visible }) {
  const { chatMessages, send, isSending } = useChat();
  const [draft, setDraft] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    if (visible) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, visible]);

  function handleSubmit(e) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || isSending) return;
    send(text);
    setDraft('');
  }

  if (!visible) return null;

  return (
    <div className="rooms-chat">
      <div className="rooms-chat__header">
        <span className="rooms-chat__title">Chat</span>
      </div>

      <div className="rooms-chat__messages">
        {chatMessages.length === 0 && (
          <p className="rooms-chat__empty">No messages yet</p>
        )}
        {chatMessages.map((msg) => {
          const isLocal = msg.from?.isLocal;
          const senderName = msg.from?.name || msg.from?.identity || 'Unknown';
          return (
            <div key={msg.id} className={`rooms-chat__entry ${isLocal ? 'rooms-chat__entry--local' : ''}`}>
              <div className="rooms-chat__meta">
                <span className="rooms-chat__sender">{senderName}</span>
                <span className="rooms-chat__time">{formatTime(msg.timestamp)}</span>
              </div>
              <p className="rooms-chat__body">{msg.message}</p>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form className="rooms-chat__form" onSubmit={handleSubmit}>
        <input
          className="rooms-chat__input"
          type="text"
          placeholder="Send a message…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={isSending}
        />
        <button
          type="submit"
          className="rooms-chat__send"
          disabled={!draft.trim() || isSending}
        >
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </button>
      </form>
    </div>
  );
}
