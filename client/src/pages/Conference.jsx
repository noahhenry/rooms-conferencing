import { useState, useEffect, useRef } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import {
  LiveKitRoom,
  RoomAudioRenderer,
  useParticipants,
} from '@livekit/components-react';
import { getLiveKitToken, kickParticipant } from '../lib/api';
import { useSocket } from '../hooks/useSocket';
import GuestQueue from '../components/GuestQueue';
import ConferenceLayout from '../components/ConferenceLayout';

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
  const [copied, setCopied] = useState(false);
  const [kicked, setKicked] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);
  const isEndingRef = useRef(false);
  const wasKickedRef = useRef(false);
  const sessionEndedRef = useRef(false);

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
    socket.emit('conference:joined', { linkCode: code, identity: participantName });

    if (!isHost) {
      socket.on('room:ended', () => {
        sessionEndedRef.current = true;
        setSessionEnded(true);
      });
      socket.on('participant:kicked', () => {
        wasKickedRef.current = true;
      });
    }

    return () => {
      if (!isHost) {
        socket.off('room:ended');
        socket.off('participant:kicked');
      }
    };
  }, [socket, code, isHost, participantName]);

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
  function handleAdmitAll() {
    guests.forEach((g) => handleAdmit(g.id));
  }

  function handleKick(identity) {
    socket.emit('host:kick-participant', { identity, linkCode: code });
    kickParticipant(code, identity);
  }

  function handleDisconnected() {
    if (wasKickedRef.current) {
      setKicked(true);
      return;
    }
    if (sessionEndedRef.current) return;
    sessionEndedRef.current = true;
    if (isHost && !isEndingRef.current) {
      isEndingRef.current = true;
      socket.emit('host:end-room', { linkCode: code });
    }
    setSessionEnded(true);
  }

  function copyGuestLink() {
    navigator.clipboard.writeText(`${window.location.origin}/room/${code}/join`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (kicked) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 rounded-full bg-red-900/30 flex items-center justify-center mx-auto mb-5">
            <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
          </div>
          <h1 className="text-xl font-semibold text-white mb-2">You've been removed</h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            You were removed from this room by the host. Contact the host if you believe this was a mistake.
          </p>
        </div>
      </div>
    );
  }

  if (sessionEnded) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 rounded-full bg-brand-600/20 flex items-center justify-center mx-auto mb-5">
            <svg className="w-8 h-8 text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 className="text-xl font-semibold text-white mb-2">Session complete</h1>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">
            {isHost ? 'You ended the session.' : 'This session has ended.'}
          </p>
          <button
            onClick={() => navigate('/')}
            className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium transition-colors"
          >
            Go home
          </button>
        </div>
      </div>
    );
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
      onDisconnected={handleDisconnected}
      className="h-screen"
    >
      <RoomAudioRenderer />
      <div className="flex h-screen bg-slate-950">
        <div className="flex-1 min-w-0">
          <ConferenceLayout isHost={isHost} />
        </div>

        {isHost && (
          <div
            className={`transition-all duration-300 border-l border-slate-800 flex flex-col ${
              queueOpen ? 'w-72' : 'w-0 overflow-hidden'
            }`}
          >
            <div className="p-3 border-b border-slate-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Waiting Room</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={copyGuestLink}
                  title="Copy invite link"
                  className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {copied ? (
                    <>
                      <svg className="w-3.5 h-3.5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <span className="text-green-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      <span>Invite link</span>
                    </>
                  )}
                </button>
                <button
                  onClick={() => setQueueOpen(false)}
                  className="text-slate-500 hover:text-slate-300"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
              <GuestQueue guests={guests} onAdmit={handleAdmit} onRemove={handleRemove} onAdmitAll={handleAdmitAll} />
              <ActiveParticipants roomCode={code} onKick={handleKick} />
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

function ActiveParticipants({ roomCode, onKick }) {
  const participants = useParticipants();
  const others = participants.filter((p) => !p.isLocal);

  if (others.length === 0) return null;

  return (
    <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
        <h2 className="font-semibold text-white text-sm">In Call</h2>
        <span className="text-xs font-medium text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
          {others.length}
        </span>
      </div>
      <ul className="divide-y divide-slate-800">
        {others.map((p) => (
          <li key={p.identity} className="flex items-center justify-between px-5 py-3.5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-slate-300 text-sm font-semibold">
                {p.identity.charAt(0).toUpperCase()}
              </div>
              <span className="text-white text-sm font-medium truncate max-w-[100px]">{p.identity}</span>
            </div>
            <button
              onClick={() => onKick(p.identity)}
              className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-red-900/60 text-slate-300 hover:text-red-300 text-xs font-medium transition-colors"
            >
              Kick
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
