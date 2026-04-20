import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { getRoom, verifyHostPassword } from '../lib/api';
import { useSocket } from '../hooks/useSocket';
import GuestQueue from '../components/GuestQueue';

export default function HostRoom() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const socket = useSocket();

  const [room, setRoom] = useState(null);
  const [hostName, setHostName] = useState('');
  const [password, setPassword] = useState('');
  const [verified, setVerified] = useState(false);
  const [guests, setGuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    getRoom(code)
      .then((r) => {
        setRoom(r);
        if (!r.requiresHostPassword) setVerified(true);
      })
      .catch(() => setError('Room not found.'))
      .finally(() => setLoading(false));
  }, [code]);

  useEffect(() => {
    if (!verified) return;

    socket.emit('host:join-room', { linkCode: code });
    socket.emit('host:get-queue', { linkCode: code });

    socket.on('queue:update', ({ guests }) => setGuests(guests));

    return () => {
      socket.off('queue:update');
    };
  }, [verified, socket, code]);

  async function handleVerify(e) {
    e.preventDefault();
    setVerifying(true);
    setError('');
    try {
      const { valid } = await verifyHostPassword(code, password);
      if (valid) setVerified(true);
      else setError('Incorrect password');
    } catch {
      setError('Verification failed');
    } finally {
      setVerifying(false);
    }
  }

  function handleAdmit(guestId) {
    socket.emit('host:admit-guest', { guestId, linkCode: code });
  }

  function handleRemove(guestId) {
    socket.emit('host:remove-guest', { guestId, linkCode: code });
  }

  function handleAdmitAll() {
    guests.forEach((g) => handleAdmit(g.id));
  }

  function handleStartCall() {
    const name = hostName.trim() || 'Host';
    navigate(`/conference/${code}`, { state: { name, isHost: true } });
  }

  function copyGuestLink() {
    navigator.clipboard.writeText(`${window.location.origin}/room/${code}/join`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) return <Screen><Spinner /></Screen>;
  if (error && !room) return <Screen><p className="text-red-400">{error}</p></Screen>;

  if (!verified) {
    return (
      <Screen>
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-bold text-white">{room?.name}</h1>
            <p className="text-slate-400 text-sm mt-1">Enter host password to manage this room</p>
          </div>
          <form onSubmit={handleVerify} className="bg-slate-900 rounded-2xl border border-slate-800 p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Host Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm"
              />
            </div>
            {error && <p className="text-red-400 text-sm">{error}</p>}
            <button
              type="submit"
              disabled={verifying}
              className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-medium transition-colors disabled:opacity-50"
            >
              {verifying ? 'Verifying…' : 'Enter Room'}
            </button>
          </form>
        </div>
      </Screen>
    );
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">{room?.name}</h1>
            <p className="text-slate-400 text-sm mt-0.5">Room code: <span className="text-white font-mono">{code}</span></p>
          </div>
          <button
            onClick={copyGuestLink}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm text-slate-300 transition-colors border border-slate-700"
          >
            {copied ? (
              <>
                <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Copied!
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Copy Guest Link
              </>
            )}
          </button>
        </div>

        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 mb-6">
          <label className="block text-sm font-medium text-slate-300 mb-1.5">Your Display Name</label>
          <input
            type="text"
            placeholder="Host"
            value={hostName}
            onChange={(e) => setHostName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm"
          />
        </div>

        <GuestQueue guests={guests} onAdmit={handleAdmit} onRemove={handleRemove} onAdmitAll={handleAdmitAll} />

        <div className="mt-6">
          <button
            onClick={handleStartCall}
            className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-base transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15 10l4.553-2.069A1 1 0 0121 8.82v6.36a1 1 0 01-1.447.89L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            Start Call
          </button>
        </div>
      </div>
    </div>
  );
}

function Screen({ children }) {
  return <div className="min-h-screen flex items-center justify-center px-4">{children}</div>;
}

function Spinner() {
  return <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />;
}
