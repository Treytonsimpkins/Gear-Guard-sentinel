import React from 'react';
import { ShieldCheck, ShieldOff, Camera, CheckCircle2, AlertTriangle, ShieldAlert, Sparkles, Volume2, UserCheck, KeyRound, Compass, UserPlus, ArrowRight, EyeOff, PackageX } from 'lucide-react';
import { Severity, SecurityEvent } from '../types';

interface ControlsPanelProps {
  isArmed: boolean;
  onToggleArm: () => void;
  baselineImage: string | null;
  baselineTime: number | null;
  onCaptureBaseline: () => void;
  onClearBaseline: () => void;
  ownerImage: string | null;
  ownerEnrolledTime: number | null;
  onEnrollOwner: () => void;
  onClearOwner: () => void;
  latestEvent: SecurityEvent | null;
  severity: Severity;
  onTestVoice: () => void;
  onOpenPinSettings: () => void;
  previousSnapshot?: string | null;
  maskedZonesCount?: number;
}

export const ControlsPanel: React.FC<ControlsPanelProps> = ({
  isArmed,
  onToggleArm,
  baselineImage,
  baselineTime,
  onCaptureBaseline,
  onClearBaseline,
  ownerImage,
  ownerEnrolledTime,
  onEnrollOwner,
  onClearOwner,
  latestEvent,
  severity,
  onTestVoice,
  onOpenPinSettings,
  previousSnapshot,
  maskedZonesCount = 0,
}) => {
  return (
    <div className="space-y-4">
      {/* 1. Main Arm / Disarm Action */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
              Guardian Mode
            </span>
            <h2 className="text-xl font-bold text-white mt-0.5">
              {isArmed ? 'System is Actively Armed' : 'System is Disarmed'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isArmed
                ? 'Evaluating video feed every 3 seconds with Gemini vision.'
                : 'Position your laptop and belongings in camera view, then arm.'}
            </p>

            {maskedZonesCount > 0 && (
              <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-950/50 text-amber-300 border border-amber-800/60 font-mono text-[11px]">
                <EyeOff className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {maskedZonesCount} Exclusion Zone{maskedZonesCount > 1 ? 's' : ''} Active (Door/Hallway Ignored)
                </span>
              </div>
            )}
          </div>

          <button
            onClick={onToggleArm}
            className={`cursor-pointer px-6 py-4 rounded-xl font-bold font-mono text-sm tracking-wide transition-all duration-300 flex items-center justify-center gap-3 shadow-xl ${
              isArmed
                ? 'bg-red-600 hover:bg-red-500 text-white shadow-red-600/30 hover:shadow-red-600/50 ring-4 ring-red-600/20 active:scale-95'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30 hover:shadow-emerald-600/50 ring-4 ring-emerald-600/20 active:scale-95'
            }`}
          >
            {isArmed ? (
              <>
                <ShieldOff className="w-5 h-5 animate-pulse" />
                DISARM GUARDIAN
              </>
            ) : (
              <>
                <ShieldCheck className="w-5 h-5" />
                ARM GUARDIAN
              </>
            )}
          </button>
        </div>
      </div>

      {/* Security PIN Protection Badge & Config */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shrink-0">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">Security PIN Protection</span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800/80 uppercase">
                Active
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Disarm requires your 4-digit PIN (prevents unauthorized deactivation)
            </p>
          </div>
        </div>

        <button
          onClick={onOpenPinSettings}
          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer shrink-0"
        >
          Change PIN
        </button>
      </div>

      {/* 2. Step 1: Baseline Setup ("Set the scene") */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 text-xs font-bold font-mono flex items-center justify-center">
                1
              </span>
              <h3 className="text-sm font-bold text-white">Set the Scene (Baseline)</h3>
            </div>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Capture one reference frame of your undisturbed laptop &amp; backpack on the desk.
              Gemini compares live activity against this image.
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-2">
            <button
              onClick={onCaptureBaseline}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-400 hover:text-cyan-300 border border-cyan-500/30 text-xs font-semibold rounded-xl transition flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <Camera className="w-3.5 h-3.5" />
              {baselineImage ? 'Recalibrate' : 'Capture Baseline'}
            </button>
            {baselineImage && (
              <button
                onClick={onClearBaseline}
                className="px-2.5 py-2 bg-slate-800/60 hover:bg-red-500/20 text-slate-400 hover:text-red-400 border border-slate-700 text-xs rounded-xl transition cursor-pointer"
                title="Reset baseline"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Baseline Preview Thumbnail if captured */}
        {baselineImage ? (
          <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center gap-4">
            <div className="relative w-24 h-16 rounded-lg overflow-hidden border border-emerald-500/40 bg-slate-950 shrink-0 shadow">
              <img
                src={baselineImage}
                alt="Baseline Reference"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-1 right-1 bg-emerald-500 text-slate-950 text-[9px] font-bold px-1 rounded">
                SAVED
              </span>
            </div>
            <div className="text-xs">
              <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Reference Scene Calibrated</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 font-mono">
                {baselineTime ? `Calibrated at ${new Date(baselineTime).toLocaleTimeString()}` : 'Ready'}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-3 py-2.5 px-3 bg-slate-950/60 border border-dashed border-slate-800 rounded-xl text-xs text-slate-400 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Recommended: Click &ldquo;Capture Baseline&rdquo; to give Gemini a clean reference frame.</span>
          </div>
        )}
      </div>

      {/* 3. Step 2: Register Owner Face (Whitelist Profile) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold font-mono flex items-center justify-center">
                2
              </span>
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-bold text-white">Owner Face Whitelist</h3>
              </div>
            </div>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Register your face so Gear Guardian recognizes you. When you are sitting at your desk working, the AI verifies you as the legitimate owner to prevent false alarms.
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-2">
            <button
              onClick={onEnrollOwner}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-emerald-400 hover:text-emerald-300 border border-emerald-500/30 text-xs font-semibold rounded-xl transition flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <UserCheck className="w-3.5 h-3.5" />
              {ownerImage ? 'Re-enroll Face' : 'Enroll Owner'}
            </button>
            {ownerImage && (
              <button
                onClick={onClearOwner}
                className="px-2.5 py-2 bg-slate-800/60 hover:bg-red-500/20 text-slate-400 hover:text-red-400 border border-slate-700 text-xs rounded-xl transition cursor-pointer"
                title="Remove owner profile"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Owner Profile Preview Thumbnail if enrolled */}
        {ownerImage ? (
          <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center gap-4">
            <div className="relative w-16 h-16 rounded-xl overflow-hidden border-2 border-emerald-500/50 bg-slate-950 shrink-0 shadow-lg shadow-emerald-500/10">
              <img
                src={ownerImage}
                alt="Enrolled Owner"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-0 inset-x-0 bg-emerald-600 text-white text-[9px] font-bold text-center py-0.2">
                OWNER
              </span>
            </div>
            <div className="text-xs">
              <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Owner Face Whitelisted</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Owner facial features remembered so you are recognized when sitting at your desk.
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5 font-mono">
                {ownerEnrolledTime ? `Enrolled at ${new Date(ownerEnrolledTime).toLocaleTimeString()}` : 'Enrolled'}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-3 py-2.5 px-3 bg-slate-950/60 border border-dashed border-slate-800 rounded-xl text-xs text-slate-400 flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Click &ldquo;Enroll Owner&rdquo; while looking at the camera to whitelist your face.</span>
          </div>
        )}
      </div>

      {/* 4. Latest Eyewitness Analysis Verdict */}
      <div className={`rounded-2xl p-5 border transition-all duration-300 shadow-xl ${
        latestEvent?.itemDisplaced || latestEvent?.baselineDiscrepancy || severity === 'alert'
          ? 'bg-red-950/30 border-red-500/50 shadow-red-500/10'
          : severity === 'warn'
          ? 'bg-amber-950/30 border-amber-500/50 shadow-amber-500/10'
          : 'bg-slate-900 border-slate-800'
      }`}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-2">
            <span>Latest Eyewitness Verdict</span>
            {latestEvent && (
              <span className="text-slate-500 font-mono text-[10px]">
                ({new Date(latestEvent.timestamp).toLocaleTimeString()})
              </span>
            )}
          </span>

          <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full ${
            latestEvent?.itemDisplaced || latestEvent?.baselineDiscrepancy || severity === 'alert'
              ? 'bg-red-500/20 text-red-400 border border-red-500/40'
              : severity === 'warn'
              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
              : isArmed
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
              : 'bg-slate-800 text-slate-400 border border-slate-700'
          }`}>
            {latestEvent?.itemDisplaced || latestEvent?.baselineDiscrepancy
              ? 'BASELINE THEFT ALERT'
              : severity === 'alert'
              ? 'SEVERITY: ALERT'
              : severity === 'warn'
              ? 'SEVERITY: WARN'
              : 'SEVERITY: NONE'}
          </span>
        </div>

        {latestEvent ? (
          <div className="space-y-3">
            <p className={`text-base font-semibold leading-relaxed ${
              latestEvent.itemDisplaced || latestEvent.baselineDiscrepancy || severity === 'alert'
                ? 'text-red-300'
                : severity === 'warn'
                ? 'text-amber-300'
                : 'text-slate-200'
            }`}>
              &ldquo;{latestEvent.description}&rdquo;
            </p>

            {/* Reaction Summary Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {(latestEvent.itemDisplaced || latestEvent.baselineDiscrepancy) && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-950/80 text-[11px] font-bold text-red-300 border border-red-800 animate-pulse">
                  <PackageX className="w-3.5 h-3.5 text-red-400" />
                  Baseline Discrepancy (Item Moved / Missing)
                </span>
              )}
              {latestEvent.angleMoved && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-950/70 text-[11px] font-medium text-red-300 border border-red-800/80 animate-pulse">
                  <Compass className="w-3.5 h-3.5 text-red-400" />
                  Angle Shift Detected (Laptop Rotated/Moved)
                </span>
              )}
              {latestEvent.newPerson && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-950/70 text-[11px] font-medium text-amber-300 border border-amber-800/80">
                  <UserPlus className="w-3.5 h-3.5 text-amber-400" />
                  New Person in Scene
                </span>
              )}
              {latestEvent.spoken && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 text-[11px] font-medium text-slate-300 border border-slate-700">
                  <Volume2 className="w-3 h-3 text-cyan-400" />
                  Spoke verbal feedback
                </span>
              )}
              {latestEvent.pushSent && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-950/60 text-[11px] font-medium text-red-300 border border-red-800/80">
                  <ShieldAlert className="w-3 h-3 text-red-400" />
                  Pushed urgent phone notification
                </span>
              )}
              {latestEvent.isQuotaExceeded && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-950/70 text-[11px] font-medium text-cyan-300 border border-cyan-800/80">
                  <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                  Local Optical Sentinel Active
                </span>
              )}
              {latestEvent.pushStatus && (
                <span className="text-[11px] text-slate-400 font-mono">
                  {latestEvent.pushStatus}
                </span>
              )}
            </div>

            {/* 3-Second Frame Delta Comparison Inspector */}
            {latestEvent.previousSnapshot && latestEvent.snapshot && (
              <div className="mt-3 p-3 bg-slate-950/80 rounded-xl border border-slate-800/90 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span className="flex items-center gap-1.5 text-cyan-400 font-semibold">
                    <span>3-Second Delta Comparison</span>
                  </span>
                  <span className="text-[10px] text-slate-500">T-3s vs T=0</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 items-center">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-slate-400 block">Previous Frame (T-3s)</span>
                    <div className="aspect-video w-full rounded-lg overflow-hidden border border-slate-700/80 bg-slate-900">
                      <img
                        src={latestEvent.previousSnapshot}
                        alt="Previous scan frame"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-slate-400 block">Current Frame (T=0)</span>
                    <div className="aspect-video w-full rounded-lg overflow-hidden border border-cyan-500/50 bg-slate-900 shadow-sm">
                      <img
                        src={latestEvent.snapshot}
                        alt="Current scan frame"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-xs text-slate-400 py-2">
            No events detected yet. Arm Guardian to begin active 3-second surveillance.
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between">
          <button
            onClick={onTestVoice}
            className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5 transition cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
            <span>Test Speaker &amp; Voice Warning</span>
          </button>

          <span className="text-[11px] font-mono text-slate-500">
            Rule: Alert pushes throttled to max 1/10s
          </span>
        </div>
      </div>
    </div>
  );
};
