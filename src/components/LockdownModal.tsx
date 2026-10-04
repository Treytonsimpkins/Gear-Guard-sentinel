import React, { useState, useEffect } from 'react';
import { Shield, ShieldAlert, KeyRound, Lock, Eye, Zap, Laptop, Clock, X, Compass, Siren } from 'lucide-react';
import { Severity, SecurityEvent } from '../types';
import { pinService } from '../services/pinService';

interface LockdownModalProps {
  isOpen: boolean;
  onClose: () => void;
  isArmed: boolean;
  severity: Severity;
  latestEvent: SecurityEvent | null;
  onDisarm: () => void;
  onOpenPinPad: () => void;
}

export const LockdownModal: React.FC<LockdownModalProps> = ({
  isOpen,
  onClose,
  isArmed,
  severity,
  latestEvent,
  onDisarm,
  onOpenPinPad,
}) => {
  const [time, setTime] = useState<string>('');
  const [pinInput, setPinInput] = useState<string>('');
  const [showPinInput, setShowPinInput] = useState<boolean>(false);
  const [pinError, setPinError] = useState<boolean>(false);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!isOpen) return null;

  const handleUnlockAttempt = () => {
    if (pinService.isPinRequiredToDisarm()) {
      if (pinService.verifyPin(pinInput)) {
        onDisarm();
        onClose();
        setPinInput('');
        setShowPinInput(false);
      } else {
        setPinError(true);
        setTimeout(() => setPinError(false), 1200);
        setPinInput('');
      }
    } else {
      onDisarm();
      onClose();
    }
  };

  const isAlert = severity === 'alert';
  const isWarn = severity === 'warn';

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col justify-between p-6 sm:p-12 transition-colors duration-500 select-none ${
        isAlert
          ? 'bg-red-950 animate-pulse'
          : isWarn
          ? 'bg-amber-950'
          : 'bg-slate-950'
      }`}
    >
      {/* Top Status Bar */}
      <div className="flex items-center justify-between font-mono text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${isAlert ? 'bg-red-400 animate-ping' : isArmed ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
          <span className="font-bold tracking-widest text-slate-200">
            GEAR GUARDIAN // ACTIVE DESK LOCKDOWN
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-slate-300">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-bold tracking-wider">{time}</span>
          </div>
          <button
            onClick={() => setShowPinInput(true)}
            className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 rounded-lg text-xs font-mono transition cursor-pointer"
          >
            Unlock
          </button>
        </div>
      </div>

      {/* Center Sentinel Eye & Clear Visual Theft Warning */}
      <div className="max-w-2xl mx-auto w-full text-center space-y-6">
        {/* Pulsing Cyber Eye */}
        <div className="relative inline-flex items-center justify-center">
          <div
            className={`w-36 h-36 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
              isAlert
                ? 'border-red-500 bg-red-900/40 shadow-[0_0_80px_rgba(239,68,68,0.7)]'
                : isWarn
                ? 'border-amber-500 bg-amber-900/40 shadow-[0_0_60px_rgba(245,158,11,0.5)]'
                : 'border-cyan-500/60 bg-cyan-950/40 shadow-[0_0_60px_rgba(6,182,212,0.3)]'
            }`}
          >
            {isAlert ? (
              <ShieldAlert className="w-16 h-16 text-red-400 animate-bounce" />
            ) : isWarn ? (
              <Siren className="w-16 h-16 text-amber-400 animate-spin" />
            ) : (
              <Eye className="w-16 h-16 text-cyan-400 animate-pulse" />
            )}
          </div>
        </div>

        <div>
          <h1
            className={`text-2xl sm:text-4xl font-black tracking-tight font-mono uppercase ${
              isAlert ? 'text-red-400' : isWarn ? 'text-amber-400' : 'text-white'
            }`}
          >
            {isAlert
              ? 'THEFT BREACH IN PROGRESS'
              : isWarn
              ? 'PROXIMITY WARNING'
              : 'MONITORED BY GEAR GUARDIAN'}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 mt-2 font-medium max-w-lg mx-auto">
            {isAlert
              ? 'Loud siren sounding and photographic police evidence pushed to owner.'
              : isWarn
              ? 'Please step away from this desk and personal belongings.'
              : 'Touching this laptop, moving items, or unplugging power sounds an emergency alarm and pushes real-time phone alerts.'}
          </p>
        </div>

        {/* Observation text if event occurred */}
        {latestEvent && (
          <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl text-xs font-mono text-slate-300 max-w-lg mx-auto">
            &ldquo;{latestEvent.description}&rdquo;
          </div>
        )}

        {/* PIN Entry Prompt */}
        {showPinInput ? (
          <div className="bg-slate-900/95 border border-slate-700 p-5 rounded-2xl max-w-xs mx-auto shadow-2xl space-y-3 animate-in zoom-in-95 duration-150">
            <span className="text-xs font-mono text-slate-300 block font-bold">
              ENTER 4-DIGIT PIN TO DISARM
            </span>
            <input
              type="password"
              maxLength={6}
              autoFocus
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleUnlockAttempt()}
              placeholder="••••"
              className={`w-full text-center text-xl tracking-widest font-mono py-2 rounded-xl bg-slate-950 border text-white outline-none ${
                pinError ? 'border-red-500 animate-shake' : 'border-slate-700 focus:border-cyan-500'
              }`}
            />
            <div className="flex gap-2">
              <button
                onClick={() => setShowPinInput(false)}
                className="w-1/2 py-2 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-xl text-xs font-mono font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleUnlockAttempt}
                className="w-1/2 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl text-xs font-mono font-bold transition cursor-pointer"
              >
                Disarm
              </button>
            </div>
          </div>
        ) : (
          <div>
            <button
              onClick={() => setShowPinInput(true)}
              className="px-6 py-3 bg-slate-900/80 hover:bg-slate-900 text-slate-300 hover:text-white border border-slate-700 rounded-xl font-mono text-xs font-bold transition cursor-pointer shadow-lg inline-flex items-center gap-2"
            >
              <Lock className="w-4 h-4 text-cyan-400" />
              <span>Owner Unlock / Disarm</span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Sensor Telemetry Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono text-slate-500 border-t border-slate-800/80 pt-4">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-slate-400">
            <Zap className="w-3 h-3 text-amber-400" />
            <span>Power Cord Tripwire Armed</span>
          </span>
          <span className="flex items-center gap-1.5 text-slate-400">
            <Laptop className="w-3 h-3 text-cyan-400" />
            <span>Lid Tamper Armed</span>
          </span>
          <span className="flex items-center gap-1.5 text-slate-400">
            <Compass className="w-3 h-3 text-purple-400" />
            <span>Tilt Sensor Active</span>
          </span>
        </div>
        <span>Press ESC or Unlock to exit</span>
      </div>
    </div>
  );
};
