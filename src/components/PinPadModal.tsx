import React, { useState, useEffect } from 'react';
import { X, Lock, Delete, CheckCircle2, AlertOctagon, KeyRound } from 'lucide-react';
import { pinService } from '../services/pinService';
import { speechService } from '../services/speech';

interface PinPadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  actionType?: 'disarm' | 'arm';
}

export const PinPadModal: React.FC<PinPadModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  actionType = 'disarm',
}) => {
  const [pinInput, setPinInput] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const [failedAttempts, setFailedAttempts] = useState<number>(0);

  useEffect(() => {
    if (isOpen) {
      setPinInput('');
      setErrorMsg(null);
      setIsShaking(false);
    }
  }, [isOpen]);

  // Physical keyboard listener
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        submitPin(pinInput);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, pinInput]);

  if (!isOpen) return null;

  const handleDigit = (digit: string) => {
    if (pinInput.length >= 8) return;
    const next = pinInput + digit;
    setPinInput(next);
    setErrorMsg(null);

    // If 4 digits entered, check immediately
    if (next.length === 4) {
      submitPin(next);
    }
  };

  const handleBackspace = () => {
    setPinInput((prev) => prev.slice(0, -1));
    setErrorMsg(null);
  };

  const handleClear = () => {
    setPinInput('');
    setErrorMsg(null);
  };

  const submitPin = (pinToTest: string) => {
    if (pinService.verifyPin(pinToTest)) {
      speechService.playTone('authorized');
      onSuccess();
      onClose();
    } else {
      setIsShaking(true);
      setErrorMsg('Incorrect PIN. Access Denied.');
      setFailedAttempts((prev) => prev + 1);
      speechService.playTone('warn');

      setTimeout(() => {
        setIsShaking(false);
        setPinInput('');
      }, 500);
    }
  };

  const targetLength = 4;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className={`relative w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl transition-transform ${
          isShaking ? 'translate-x-[-8px] animate-pulse duration-75' : ''
        }`}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 mx-auto flex items-center justify-center mb-3 shadow-lg shadow-cyan-500/10">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-white font-mono tracking-tight">
            {actionType === 'disarm' ? 'SECURITY PIN REQUIRED' : 'ENTER PIN TO ARM'}
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {actionType === 'disarm'
              ? 'Authorized PIN required to disarm security monitoring'
              : 'Enter PIN to confirm arming'}
          </p>
        </div>

        {/* PIN Indicators (Dots) */}
        <div className="flex items-center justify-center gap-3 mb-6">
          {Array.from({ length: targetLength }).map((_, idx) => (
            <div
              key={idx}
              className={`w-4 h-4 rounded-full border-2 transition-all duration-200 ${
                idx < pinInput.length
                  ? errorMsg
                    ? 'bg-red-500 border-red-400 scale-110 shadow-lg shadow-red-500/50'
                    : 'bg-cyan-400 border-cyan-300 scale-110 shadow-lg shadow-cyan-400/50'
                  : 'bg-slate-950 border-slate-700'
              }`}
            />
          ))}
        </div>

        {/* Error message */}
        {errorMsg && (
          <div className="mb-4 py-2 px-3 bg-red-950/50 border border-red-500/40 rounded-xl text-center text-xs font-mono text-red-300 flex items-center justify-center gap-1.5 animate-bounce">
            <AlertOctagon className="w-3.5 h-3.5 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Keypad Grid */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              onClick={() => handleDigit(digit)}
              className="h-14 rounded-2xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700/80 text-xl font-mono font-bold text-white active:scale-95 transition shadow-sm cursor-pointer flex items-center justify-center select-none"
            >
              {digit}
            </button>
          ))}

          <button
            onClick={handleClear}
            className="h-14 rounded-2xl bg-slate-800/50 hover:bg-slate-800 border border-slate-700/40 text-xs font-mono font-semibold text-slate-400 active:scale-95 transition cursor-pointer flex items-center justify-center select-none"
          >
            CLEAR
          </button>

          <button
            onClick={() => handleDigit('0')}
            className="h-14 rounded-2xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700/80 text-xl font-mono font-bold text-white active:scale-95 transition shadow-sm cursor-pointer flex items-center justify-center select-none"
          >
            0
          </button>

          <button
            onClick={handleBackspace}
            className="h-14 rounded-2xl bg-slate-800/50 hover:bg-slate-800 border border-slate-700/40 text-slate-300 active:scale-95 transition cursor-pointer flex items-center justify-center select-none"
            title="Backspace"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        {/* Hint footer */}
        <div className="text-center text-[11px] text-slate-500 font-mono mt-2">
          <span>Default PIN: </span>
          <span className="text-cyan-400 font-bold">1234</span>
          <span className="text-slate-600"> &bull; (Changeable in settings)</span>
        </div>
      </div>
    </div>
  );
};
