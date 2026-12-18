import React, { useCallback, useEffect, useState } from 'react';

const PASSCODE = '0034';
const LENGTH = PASSCODE.length;

interface LockScreenProps {
  onUnlock: () => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

export const LockScreen: React.FC<LockScreenProps> = ({ onUnlock }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);

  const press = useCallback(
    (key: string) => {
      if (error) return;
      if (key === 'del') {
        setCode((c) => c.slice(0, -1));
        return;
      }
      setCode((c) => (c.length < LENGTH ? c + key : c));
    },
    [error],
  );

  useEffect(() => {
    if (code.length !== LENGTH) return;
    if (code === PASSCODE) {
      onUnlock();
    } else {
      setError(true);
      const t = setTimeout(() => {
        setError(false);
        setCode('');
      }, 600);
      return () => clearTimeout(t);
    }
  }, [code, onUnlock]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('del');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press]);

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#0b1020] font-sans text-white select-none">
      <div className="mb-2 px-6 text-center text-2xl font-bold tracking-wide">Education Demo environment</div>
      <p className="mb-8 text-sm text-white/60">Enter passcode</p>

      <div className={`mb-12 flex gap-4 ${error ? 'animate-[shake_0.4s]' : ''}`}>
        {Array.from({ length: LENGTH }).map((_, i) => (
          <span
            key={i}
            className={`h-4 w-4 rounded-full border-2 transition-colors ${
              error
                ? 'border-red-500 bg-red-500'
                : i < code.length
                  ? 'border-white bg-white'
                  : 'border-white/40'
            }`}
          />
        ))}
      </div>

      <div className="grid grid-cols-3 gap-5">
        {KEYS.map((k, i) =>
          k === '' ? (
            <span key={i} />
          ) : (
            <button
              key={i}
              type="button"
              aria-label={k === 'del' ? 'Delete' : k}
              onClick={() => press(k)}
              className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-white/10 text-2xl font-medium transition active:scale-95 active:bg-white/25"
            >
              {k === 'del' ? '⌫' : k}
            </button>
          ),
        )}
      </div>

      <p className={`mt-8 h-5 text-sm text-red-400 ${error ? 'opacity-100' : 'opacity-0'}`}>
        Incorrect passcode
      </p>

      <style>{`@keyframes shake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}`}</style>
    </div>
  );
};
