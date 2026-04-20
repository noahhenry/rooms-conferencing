import { useEffect, useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { useSocket } from '../hooks/useSocket';

export default function GuestWaiting() {
  const { code } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const socket = useSocket();
  const [removed, setRemoved] = useState(false);

  const guestName = state?.name || 'Guest';

  useEffect(() => {
    if (!state?.guestId) {
      navigate(`/room/${code}/join`);
      return;
    }

    socket.on('guest:admitted', () => {
      navigate(`/conference/${code}`, { state: { name: guestName, isHost: false } });
    });

    socket.on('guest:removed', () => {
      setRemoved(true);
    });

    return () => {
      socket.off('guest:admitted');
      socket.off('guest:removed');
    };
  }, [socket, code, state, guestName, navigate]);

  if (removed) {
    return (
      <Screen>
        <div className="text-center">
          <div className="w-14 h-14 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Removed from room</h2>
          <p className="text-slate-400 text-sm mb-6">The host has removed you from this session.</p>
          <button
            onClick={() => navigate(`/room/${code}/join`)}
            className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium transition-colors"
          >
            Try Again
          </button>
        </div>
      </Screen>
    );
  }

  return (
    <Screen>
      <div className="text-center">
        <div className="relative w-16 h-16 mx-auto mb-6">
          <div className="absolute inset-0 rounded-full bg-brand-600/20 animate-ping" />
          <div className="relative w-16 h-16 rounded-full bg-brand-600/30 flex items-center justify-center">
            <svg className="w-7 h-7 text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        </div>

        <h2 className="text-xl font-semibold text-white mb-1">Waiting to be admitted</h2>
        <p className="text-slate-400 text-sm">
          Hi <span className="text-white font-medium">{guestName}</span> — the host will let you in shortly.
        </p>

        <div className="mt-8 flex items-center justify-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-2 h-2 rounded-full bg-brand-500 animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    </Screen>
  );
}

function Screen({ children }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">{children}</div>
  );
}
