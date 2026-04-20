import { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import {
  LiveKitRoom,
  VideoConference,
  RoomAudioRenderer,
} from '@livekit/components-react';
import { getLiveKitToken } from '../lib/api';
import { useSocket } from '../hooks/useSocket';
import GuestQueue from '../components/GuestQueue';

export default function Conference() {
  const { code } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const socket = useSocket();

  const [token, setToken] = useState(null);
  const [livekitUrl, setLivekitUrl] = useState(null);
  const [error, setError] = useState('');
  const [guests, setGuests] = useState([]);
  const [queueOpen, setQueueOpen] = useState(true);

  const participantName = state?.name || 'Participant';
  const isHost = !!state?.isHost;

  useEffect(() => {
    if (!state?.name) {
      navigate(isHost ? `/room/${code}/host` : `/room/${code}/join`);
      return;
    }

    getLiveKitToken({ roomName: code, participantName, isHost })
      .then(({ token, livekitUrl }) => {
        setToken(token);
        setLivekitUrl(livekitUrl);
      })
      .catch(() => setError('Failed to connect. Please try again.'));
  }, [code, participantName, isHost]);

  useEffect(() => {
    if (!isHost) return;

    socket.emit('host:join-room', { linkCode: code });
    socket.emit('host:get-queue', { linkCode: code });
    socket.on('queue:update', ({ guests }) => setGuests(guests));

    return () => socket.off('queue:update');
  }, [isHost, socket, code]);

  function handleAdmit(guestId) {
    socket.emit('host:admit-guest', { guestId, linkCode: code });
  }

  function handleRemove(guestId) {
    socket.emit('host:remove-guest', { guestId, linkCode: code });
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button onClick={() => navigate('/')} className="text-brand-400 hover:text-brand-300 text-sm">
            Go home
          </button>
        </div>
      </div>
    );
  }

  if (!token || !livekitUrl) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Connecting to room…</p>
        </div>
      </div>
    );
  }

  return (
    <LiveKitRoom
      token={token}
      serverUrl={livekitUrl}
      connect={true}
      video={true}
      audio={true}
      onDisconnected={() => navigate('/')}
      className="h-screen"
    >
      <RoomAudioRenderer />
      <div className="flex h-screen bg-slate-950">
        <div className="flex-1 min-w-0">
          <VideoConference />
        </div>

        {isHost && (
          <div
            className={`transition-all duration-300 border-l border-slate-800 flex flex-col ${
              queueOpen ? 'w-72' : 'w-0 overflow-hidden'
            }`}
          >
            <div className="p-3 border-b border-slate-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Waiting Room</span>
              <button
                onClick={() => setQueueOpen(false)}
                className="text-slate-500 hover:text-slate-300"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              <GuestQueue guests={guests} onAdmit={handleAdmit} onRemove={handleRemove} />
            </div>
          </div>
        )}

        {isHost && !queueOpen && (
          <button
            onClick={() => setQueueOpen(true)}
            className="absolute top-4 right-4 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm text-white border border-slate-700 transition-colors z-10"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {guests.length > 0 && (
              <span className="bg-brand-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {guests.length}
              </span>
            )}
          </button>
        )}
      </div>
    </LiveKitRoom>
  );
}
