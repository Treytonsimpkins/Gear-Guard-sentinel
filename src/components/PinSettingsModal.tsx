import React, { useState } from 'react';
import { X, KeyRound, Check, ShieldCheck, AlertCircle } from 'lucide-react';
import { pinService } from '../services/pinService';
import { speechService } from '../services/speech';

interface PinSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPinUpdated: () => void;
}

export const PinSettingsModal: React.FC<PinSettingsModalProps> = ({
  isOpen,
  onClose,
  onPinUpdated,
}) => {
  const [currentPinInput, setCurrentPinInput] = useState<string>('');
  const [newPin, setNewPin] = useState<string>('');
  const [confirmPin, setConfirmPin] = useState<string>('');
  const [requireToDisarm, setRequireToDisarm] = useState<boolean>(() =>
    pinService.isPinRequiredToDisarm()
  );
  const [requireToArm, setRequireToArm] = useState<boolean>(() =>
    pinService.isPinRequiredToArm()
  );
  const [statusMsg, setStatusMsg] = useState<{ text: string; error?: boolean } | null>(null);

  if (!isOpen) return null;

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    // Verify current PIN if set
    if (!pinService.verifyPin(currentPinInput)) {
      setStatusMsg({ text: 'Current PIN is incorrect. (Default is 1234)', error: true });
      return;
    }

    if (!/^\d{4,6}$/.test(newPin)) {
      setStatusMsg({ text: 'New PIN must be 4 to 6 digits long.', error: true });
      return;
    }

    if (newPin !== confirmPin) {
      setStatusMsg({ text: 'New PIN and confirmation do not match.', error: true });
      return;
    }

    pinService.setPin(newPin);
    pinService.setPinRequiredToDisarm(requireToDisarm);
    pinService.setPinRequiredToArm(requireToArm);

    speechService.playTone('authorized');
    setStatusMsg({ text: 'Security PIN updated successfully!', error: false });
    onPinUpdated();

    setTimeout(() => {
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="p-2.5 rounded-2xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Security PIN Settings</h3>
            <p className="text-xs text-slate-400">Protect arming and disarming against tampering</p>
          </div>
        </div>

        <form onSubmit={handleSavePin} className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase text-slate-400 mb-1">
              Current PIN (Default: 1234)
            </label>
            <input
              type="password"
              maxLength={8}
              value={currentPinInput}
              onChange={(e) => setCurrentPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="Enter current PIN"
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl text-sm font-mono text-white outline-none tracking-widest"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-mono uppercase text-slate-400 mb-1">
                New PIN (4-6 digits)
              </label>
              <input
                type="password"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                placeholder="4 digits"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl text-sm font-mono text-white outline-none tracking-widest"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-slate-400 mb-1">
                Confirm PIN
              </label>
              <input
                type="password"
                maxLength={6}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Repeat PIN"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl text-sm font-mono text-white outline-none tracking-widest"
                required
              />
            </div>
          </div>

          {/* Toggle options */}
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2.5">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs text-slate-300 font-medium">Require PIN to Disarm</span>
              <input
                type="checkbox"
                checked={requireToDisarm}
                onChange={(e) => setRequireToDisarm(e.target.checked)}
                className="w-4 h-4 rounded text-cyan-500 accent-cyan-500 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs text-slate-300 font-medium">Require PIN to Arm</span>
              <input
                type="checkbox"
                checked={requireToArm}
                onChange={(e) => setRequireToArm(e.target.checked)}
                className="w-4 h-4 rounded text-cyan-500 accent-cyan-500 cursor-pointer"
              />
            </label>
          </div>

          {statusMsg && (
            <div
              className={`p-2.5 rounded-xl text-xs font-mono text-center flex items-center justify-center gap-1.5 ${
                statusMsg.error
                  ? 'bg-red-950/60 text-red-300 border border-red-500/40'
                  : 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/40'
              }`}
            >
              {statusMsg.error ? (
                <AlertCircle className="w-3.5 h-3.5 text-red-400" />
              ) : (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>{statusMsg.text}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold font-mono tracking-wide shadow-lg shadow-cyan-600/20 cursor-pointer flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Save PIN Settings</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
