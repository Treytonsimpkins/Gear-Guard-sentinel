import React from 'react';
import { Shield, ShieldAlert, AlertTriangle, ShieldCheck, Volume2, VolumeX, Smartphone, Beaker, KeyRound, Lock, Image as ImageIcon } from 'lucide-react';
import { Severity } from '../types';

interface StatusHeaderProps {
  isArmed: boolean;
  severity: Severity;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenQR: () => void;
  onOpenSimulate: () => void;
  onOpenPinSettings?: () => void;
  onOpenLockdown?: () => void;
  onOpenThumbnail?: () => void;
}

export const StatusHeader: React.FC<StatusHeaderProps> = ({
  isArmed,
  severity,
  isMuted,
  onToggleMute,
  onOpenQR,
  onOpenSimulate,
  onOpenPinSettings,
  onOpenLockdown,
  onOpenThumbnail,
}) => {
  return (
    <header className="w-full bg-slate-900/80 backdrop-blur-md border-b border-slate-800/80 sticky top-0 z-30 px-4 lg:px-8 py-3.5 transition-colors">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors shadow-lg ${
              severity === 'alert'
                ? 'bg-red-500/20 text-red-400 border border-red-500/40 shadow-red-500/20'
                : severity === 'warn'
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40 shadow-amber-500/20'
                : isArmed
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-emerald-500/20'
                : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shadow-cyan-500/10'
            }`}>
              {severity === 'alert' ? (
                <ShieldAlert className="w-5 h-5 animate-bounce" />
              ) : severity === 'warn' ? (
                <AlertTriangle className="w-5 h-5" />
              ) : isArmed ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <Shield className="w-5 h-5" />
              )}
            </div>
            {isArmed && (
              <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
              </span>
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-black tracking-tight text-white font-mono flex items-center gap-1.5">
                GEAR<span className="text-cyan-400">GUARDIAN</span>
              </h1>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800/60 uppercase">
                AI Eyewitness
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Intelligent webcam sentinel &bull; Deterrent voice &bull; Instant phone pushes
            </p>
          </div>
        </div>

        {/* Global Live Status Banner */}
        <div className="flex items-center gap-2">
          {/* Status Indicator */}
          <div className={`flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl border text-xs font-semibold font-mono transition-all ${
            !isArmed
              ? 'bg-slate-950/60 text-slate-400 border-slate-800'
              : severity === 'alert'
              ? 'bg-red-500/20 text-red-300 border-red-500/50 shadow-lg shadow-red-500/20 animate-pulse'
              : severity === 'warn'
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-lg shadow-amber-500/20'
              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 shadow-lg shadow-emerald-500/10'
          }`}>
            <span className={`w-2.5 h-2.5 rounded-full ${
              !isArmed
                ? 'bg-slate-500'
                : severity === 'alert'
                ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.9)]'
                : severity === 'warn'
                ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
            }`} />
            <span>
              {!isArmed
                ? 'SYSTEM DISARMED'
                : severity === 'alert'
                ? 'CRITICAL ALERT: INTRUSION'
                : severity === 'warn'
                ? 'WARNING: PROXIMITY'
                : 'ALL CLEAR: WATCHING GEAR'}
            </span>
          </div>

          {/* Quick Actions */}
          <button
            onClick={onToggleMute}
            title={isMuted ? 'Unmute voice warnings' : 'Mute voice warnings'}
            className={`p-2 rounded-xl border text-xs font-medium transition cursor-pointer flex items-center gap-1.5 ${
              isMuted
                ? 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20'
                : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span className="hidden md:inline">{isMuted ? 'Muted' : 'Sound ON'}</span>
          </button>

          <button
            onClick={onOpenQR}
            title="Subscribe to phone alerts"
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-cyan-400 hover:text-cyan-300 text-xs font-medium transition cursor-pointer flex items-center gap-1.5"
          >
            <Smartphone className="w-4 h-4" />
            <span className="hidden md:inline">Phone Push</span>
          </button>

          {onOpenLockdown && (
            <button
              onClick={onOpenLockdown}
              title="Activate Full-Screen Kiosk Lockdown Sentinel Screen"
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-purple-300 hover:text-purple-200 text-xs font-medium transition cursor-pointer flex items-center gap-1.5"
            >
              <Lock className="w-4 h-4 text-purple-400" />
              <span className="hidden md:inline">Lockdown Screen</span>
            </button>
          )}

          {onOpenPinSettings && (
            <button
              onClick={onOpenPinSettings}
              title="Configure Security PIN"
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white text-xs font-medium transition cursor-pointer flex items-center gap-1.5"
            >
              <KeyRound className="w-4 h-4 text-cyan-400" />
              <span className="hidden md:inline">PIN Settings</span>
            </button>
          )}

          {onOpenThumbnail && (
            <button
              onClick={onOpenThumbnail}
              title="Devpost / Hackathon Showcase Thumbnail (16:9)"
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-cyan-300 hover:text-cyan-200 text-xs font-medium transition cursor-pointer flex items-center gap-1.5"
            >
              <ImageIcon className="w-4 h-4 text-cyan-400" />
              <span className="hidden md:inline">Thumbnail</span>
            </button>
          )}

          <button
            onClick={onOpenSimulate}
            title="Test detection scenarios"
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-amber-400 hover:text-amber-300 text-xs font-medium transition cursor-pointer flex items-center gap-1.5"
          >
            <Beaker className="w-4 h-4" />
            <span className="hidden md:inline">Test Scenarios</span>
          </button>
        </div>
      </div>
    </header>
  );
};
