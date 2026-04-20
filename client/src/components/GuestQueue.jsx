export default function GuestQueue({ guests, onAdmit, onRemove, onAdmitAll }) {
  return (
    <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
        <h2 className="font-semibold text-white text-sm">Waiting Room</h2>
        <div className="flex items-center gap-2">
          {guests.length > 1 && onAdmitAll && (
            <button
              onClick={onAdmitAll}
              className="text-xs font-medium text-brand-400 hover:text-brand-300 transition-colors"
            >
              Admit All
            </button>
          )}
          <span className="text-xs font-medium text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
            {guests.length} waiting
          </span>
        </div>
      </div>

      {guests.length === 0 ? (
        <div className="px-5 py-8 text-center">
          <p className="text-slate-500 text-sm">No guests waiting yet</p>
          <p className="text-slate-600 text-xs mt-1">Share your guest link to invite people</p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-800">
          {guests.map((guest) => (
            <li key={guest.id} className="flex items-center justify-between px-5 py-3.5">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-brand-600/20 flex items-center justify-center text-brand-400 text-sm font-semibold">
                  {guest.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-white text-sm font-medium">{guest.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onAdmit(guest.id)}
                  className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-medium transition-colors"
                >
                  Admit
                </button>
                <button
                  onClick={() => onRemove(guest.id)}
                  className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-red-900/60 text-slate-300 hover:text-red-300 text-xs font-medium transition-colors"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
