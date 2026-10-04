import React, { useState, useEffect } from 'react';
import { Zap, Laptop, Mic, ShieldAlert, Cpu, CheckCircle2, Compass, Volume2, Siren } from 'lucide-react';
import { hardwareSensors, HardwareSensorStatus } from '../services/hardwareSensors';
import { speechService } from '../services/speech';

interface HardwareSensorsCardProps {
  isArmed: boolean;
}

export const HardwareSensorsCard: React.FC<HardwareSensorsCardProps> = ({ isArmed }) => {
  const [status, setStatus] = useState<HardwareSensorStatus>(hardwareSensors.getStatus());
  const [acEnabled, setAcEnabled] = useState(true);
  const [lidEnabled, setLidEnabled] = useState(true);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [acousticEnabled, setAcousticEnabled] = useState(false);
  const [isSirenTesting, setIsSirenTesting] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setStatus(hardwareSensors.getStatus());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleToggleAc = () => {
    const next = !acEnabled;
    setAcEnabled(next);
    hardwareSensors.setAcTripwireEnabled(next);
  };

  const handleToggleLid = () => {
    const next = !lidEnabled;
    setLidEnabled(next);
    hardwareSensors.setLidTripwireEnabled(next);
  };

  const handleToggleMotion = () => {
    const next = !motionEnabled;
    setMotionEnabled(next);
    hardwareSensors.setMotionTripwireEnabled(next);
  };

  const handleToggleAcoustic = async () => {
    const next = !acousticEnabled;
    setAcousticEnabled(next);
    await hardwareSensors.setAcousticTripwireEnabled(next);
  };

  const handleTestWarbleSiren = () => {
    if (isSirenTesting) {
      speechService.stopWarbleSiren();
      setIsSirenTesting(false);
    } else {
      setIsSirenTesting(true);
      speechService.startWarbleSiren(4);
      setTimeout(() => setIsSirenTesting(false), 4000);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <span>Hardware Sensor Amplifiers</span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                Native OS Tripwires
              </span>
            </h3>
            <p className="text-xs text-slate-400">Physical computer hardware sensors operating in parallel with AI vision</p>
          </div>
        </div>

        {/* Siren Sound Pressure Test Button */}
        <button
          onClick={handleTestWarbleSiren}
          className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition cursor-pointer shadow-sm ${
            isSirenTesting
              ? 'bg-red-600 text-white animate-pulse ring-2 ring-red-400/50'
              : 'bg-slate-800 hover:bg-slate-700 text-red-300 border border-red-500/30'
          }`}
          title="Test synthesized dual-oscillator acoustic warble siren"
        >
          <Siren className="w-3.5 h-3.5 text-red-400" />
          <span>{isSirenTesting ? 'Siren Blaring (Stop)' : 'Test Alarm Siren'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* 1. AC Charger Tripwire */}
        <div
          onClick={handleToggleAc}
          className={`p-3 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
            acEnabled
              ? 'bg-slate-950 border-amber-500/40 hover:border-amber-500/60'
              : 'bg-slate-950/40 border-slate-800 opacity-60'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
              <Zap className="w-4 h-4" />
            </div>
            <span
              className={`text-[9px] font-mono uppercase font-bold px-1.5 py-0.5 rounded ${
                acEnabled ? 'bg-amber-950 text-amber-300 border border-amber-800' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {acEnabled ? 'ARMED' : 'OFF'}
            </span>
          </div>
          <div>
            <h4 className="text-xs font-bold text-white mb-0.5">Power Cord Unplug</h4>
            <p className="text-[11px] text-slate-400 leading-snug">
              Alarms instantly if charger cable is disconnected.
            </p>
          </div>
          <div className="mt-2 text-[10px] font-mono text-slate-500 flex items-center gap-1">
            <span className={`w-1.5 h-1.5 rounded-full ${status.isCharging ? 'bg-emerald-400' : 'bg-slate-500'}`} />
            <span>{status.isCharging ? 'AC Connected' : 'On Battery'}</span>
          </div>
        </div>

        {/* 2. Lid Shut / Screen Sleep Tripwire */}
        <div
          onClick={handleToggleLid}
          className={`p-3 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
            lidEnabled
              ? 'bg-slate-950 border-cyan-500/40 hover:border-cyan-500/60'
              : 'bg-slate-950/40 border-slate-800 opacity-60'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400">
              <Laptop className="w-4 h-4" />
            </div>
            <span
              className={`text-[9px] font-mono uppercase font-bold px-1.5 py-0.5 rounded ${
                lidEnabled ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {lidEnabled ? 'ARMED' : 'OFF'}
            </span>
          </div>
          <div>
            <h4 className="text-xs font-bold text-white mb-0.5">Lid &amp; Screen Tamper</h4>
            <p className="text-[11px] text-slate-400 leading-snug">
              Alarms if laptop lid shuts or screen turns off.
            </p>
          </div>
          <div className="mt-2 text-[10px] font-mono text-slate-500 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-cyan-400" />
            <span>Active Display Lock</span>
          </div>
        </div>

        {/* 3. Accelerometer & Tilt Gyroscope */}
        <div
          onClick={handleToggleMotion}
          className={`p-3 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
            motionEnabled
              ? 'bg-slate-950 border-purple-500/40 hover:border-purple-500/60'
              : 'bg-slate-950/40 border-slate-800 opacity-60'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400">
              <Compass className="w-4 h-4" />
            </div>
            <span
              className={`text-[9px] font-mono uppercase font-bold px-1.5 py-0.5 rounded ${
                motionEnabled ? 'bg-purple-950 text-purple-300 border border-purple-800' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {motionEnabled ? 'ARMED' : 'OFF'}
            </span>
          </div>
          <div>
            <h4 className="text-xs font-bold text-white mb-0.5">Tilt &amp; G-Force Lift</h4>
            <p className="text-[11px] text-slate-400 leading-snug">
              Detects physical laptop pickup or table slide.
            </p>
          </div>
          <div className="mt-2 text-[10px] font-mono text-slate-500 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-purple-400" />
            <span>Gyroscopic Sentinel</span>
          </div>
        </div>

        {/* 4. Acoustic Impact Tripwire */}
        <div
          onClick={handleToggleAcoustic}
          className={`p-3 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
            acousticEnabled
              ? 'bg-slate-950 border-rose-500/40 hover:border-rose-500/60'
              : 'bg-slate-950/40 border-slate-800 opacity-60'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400">
              <Mic className="w-4 h-4" />
            </div>
            <span
              className={`text-[9px] font-mono uppercase font-bold px-1.5 py-0.5 rounded ${
                acousticEnabled ? 'bg-rose-950 text-rose-300 border border-rose-800' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {acousticEnabled ? 'ARMED' : 'OPT-IN'}
            </span>
          </div>
          <div>
            <h4 className="text-xs font-bold text-white mb-0.5">Acoustic Spike (Mic)</h4>
            <p className="text-[11px] text-slate-400 leading-snug">
              Detects chair scrape, zipper, or table knocks.
            </p>
          </div>
          <div className="mt-2 text-[10px] font-mono text-slate-500 flex items-center gap-1">
            <span>{acousticEnabled ? `Audio: ${status.currentDecibels} dB` : 'Click to enable mic'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

