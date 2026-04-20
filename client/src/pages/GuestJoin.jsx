import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getRoom } from '../lib/api';
import { useSocket } from '../hooks/useSocket';

export default function GuestJoin() {
  const { code } = useParams();
  const navigate = useNavigate();
  const socket = useSocket();

  const [room, setRoom] = useState(null);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getRoom(code)
      .then(setRoom)
      .catch(() => setError('Room not found.'))
      .finally(() => setLoading(false));
  }, [code]);

  useEffect(() => {
    socket.on('guest:joined-waiting', ({ guestId }) => {
      navigate(`/room/${code}/waiting`, { state: { guestId, name } });
    });

    socket.on('error', ({ message }) => {
      setError(message);
      setJoining(false);
    });

    return () => {
      socket.off('guest:joined-waiting');
      socket.off('error');
    };
  }, [socket, code, name, navigate]);

  function handleJoin(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setError('');
    setJoining(true);
    socket.emit('guest:request-join', { linkCode: code, name: name.trim(), password });
  }

  if (loading) return <Screen><Spinner /></Screen>;
  if (error && !room) return <Screen><p className="text-red-400">{error}</p></Screen>;

  return (
    <Screen>
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="text-slate-400 text-sm mb-1">You're joining</p>
          <h1 className="text-2xl font-bold text-white">{room?.name}</h1>
        </div>

        <form onSubmit={handleJoin} className="bg-slate-900 rounded-2xl border border-slate-800 p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Your Name</label>
            <input
              type="text"
              placeholder="How should we introduce you?"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent text-sm"
            />
          </div>

          {room?.requiresGuestPassword && (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Room Password</label>
              <input
                type="password"
                placeholder="Enter the room password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent text-sm"
              />
            </div>
          )}

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={joining}
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-medium transition-colors disabled:opacity-50"
          >
            {joining ? 'Joining…' : 'Join Room'}
          </button>
        </form>
      </div>
    </Screen>
  );
}

function Screen({ children }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">{children}</div>
  );
}

function Spinner() {
  return (
    <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
  );
}
