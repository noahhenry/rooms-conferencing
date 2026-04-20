import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createRoom } from '../lib/api';

export default function Home() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('create');

  const [createForm, setCreateForm] = useState({ name: '', hostPassword: '', guestPassword: '' });
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { linkCode } = await createRoom(createForm);
      navigate(`/room/${linkCode}/host`, { state: { justCreated: true } });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleJoin(e) {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (!code) return;
    navigate(`/room/${code}/join`);
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-10 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-600 mb-4">
            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15 10l4.553-2.069A1 1 0 0121 8.82v6.36a1 1 0 01-1.447.89L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-white">Rooms</h1>
          <p className="text-slate-400 mt-1">Host-to-many video conferencing</p>
        </div>

        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="flex border-b border-slate-800">
            {['create', 'join'].map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 py-3.5 text-sm font-medium transition-colors ${
                  tab === t
                    ? 'text-white bg-slate-800'
                    : 'text-slate-400 hover:text-slate-300'
                }`}
              >
                {t === 'create' ? 'Create Room' : 'Join Room'}
              </button>
            ))}
          </div>

          <div className="p-6">
            {tab === 'create' ? (
              <form onSubmit={handleCreate} className="space-y-4">
                <Field
                  label="Room Name"
                  placeholder="e.g. Weekly Standup"
                  value={createForm.name}
                  onChange={(v) => setCreateForm((f) => ({ ...f, name: v }))}
                  required
                />
                <Field
                  label="Host Password"
                  placeholder="Optional — secures your host link"
                  value={createForm.hostPassword}
                  onChange={(v) => setCreateForm((f) => ({ ...f, hostPassword: v }))}
                  type="password"
                />
                <Field
                  label="Guest Password"
                  placeholder="Optional — require guests to enter a password"
                  value={createForm.guestPassword}
                  onChange={(v) => setCreateForm((f) => ({ ...f, guestPassword: v }))}
                  type="password"
                />
                {error && <p className="text-red-400 text-sm">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-medium transition-colors disabled:opacity-50"
                >
                  {loading ? 'Creating…' : 'Create Room'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleJoin} className="space-y-4">
                <Field
                  label="Room Code"
                  placeholder="e.g. AB12CD34"
                  value={joinCode}
                  onChange={setJoinCode}
                  required
                />
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-medium transition-colors"
                >
                  Join Room
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, placeholder, value, onChange, type = 'text', required }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-300 mb-1.5">{label}</label>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent text-sm"
      />
    </div>
  );
}
