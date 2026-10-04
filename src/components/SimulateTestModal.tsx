import React, { useState } from 'react';
import { X, Beaker, CheckCircle2, AlertTriangle, ShieldAlert, Volume2, Bell, RotateCcw, ArrowUpRight, Footprints, PackageX } from 'lucide-react';
import { Severity } from '../types';

interface SimulateTestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTriggerSimulation: (severity: Severity, description: string) => void;
}

export const SimulateTestModal: React.FC<SimulateTestModalProps> = ({
  isOpen,
  onClose,
  onTriggerSimulation,
}) => {
  const [activeTab, setActiveTab] = useState<'scenarios' | 'movement'>('scenarios');

  if (!isOpen) return null;

  // Realistic Thief Scenarios
  const scenarios: Array<{
    code: string;
    title: string;
    severity: Severity;
    description: string;
    details: string;
    reaction: string;
    buttonLabel: string;
  }> = [
    {
      code: 'Scenario A',
      title: 'Grab and Run',
      severity: 'alert',
      description: 'A person rushed up to the desk, grabbed the laptop, and immediately fled the camera view.',
      details: 'Sudden approach + laptop snatched + leaves frame.',
      reaction: 'Immediate Alert! Speaks aloud: "Security alert. Step away now." Dispatches urgent push to phone.',
      buttonLabel: 'Simulate Grab & Run (Alert)',
    },
    {
      code: 'Scenario B',
      title: 'Slow Theft',
      severity: 'alert',
      description: 'A person crept up, placed hands around the laptop sides, slowly moved it across the desk, and carried it away.',
      details: 'Gradual stealthy movement + hands surrounding gear + carry away.',
      reaction: 'Immediate Alert! Recognizes gradual theft sequence. Speaks warning and pushes alert.',
      buttonLabel: 'Simulate Slow Theft (Alert)',
    },
    {
      code: 'Scenario C',
      title: 'Table Bump (No Alert)',
      severity: 'none',
      description: 'Desk experienced a slight physical bump/vibration. Belongings and laptop remain untouched.',
      details: 'Transient surface vibration without laptop rotation, lift, or reaching hands.',
      reaction: 'No Alert! Stays in All Clear green mode. Prevents false alarms on accidental table taps.',
      buttonLabel: 'Simulate Table Bump (No Alert)',
    },
    {
      code: 'Scenario D',
      title: 'Owner Present (False-Positive Filter)',
      severity: 'none',
      description: 'Registered owner sitting at desk, working normally without leaving or taking gear.',
      details: 'Legitimate owner presence recognized at desk.',
      reaction: 'No Alert! Filters out normal owner presence so you are not harassed at your own desk.',
      buttonLabel: 'Simulate Owner Present (No Alert)',
    },
    {
      code: 'Scenario E',
      title: 'Baseline Bag Snatched (Item Theft)',
      severity: 'alert',
      description: 'ALERT: Backpack missing from chair compared to baseline! Item stolen from scene.',
      details: 'Object visible in baseline calibration reference is gone or picked up.',
      reaction: 'Immediate Baseline Theft Alert! Sound siren and push urgent phone notification.',
      buttonLabel: 'Simulate Baseline Bag Snatched (Alert)',
    },
  ];

  // Basic Movement Matrix Tests from Prompt
  const movementTests: Array<{
    testName: string;
    action: string;
    severity: Severity;
    description: string;
    expected: string;
  }> = [
    {
      testName: 'No Movement',
      action: 'Leave laptop untouched for 5–10 min',
      severity: 'none',
      description: 'Laptop and backpack sitting still, no person present.',
      expected: 'No alert (Continuous green surveillance)',
    },
    {
      testName: 'Small Movement',
      action: 'Slightly bump or tap the desk',
      severity: 'none',
      description: 'Minor desk vibration without contact with laptop.',
      expected: 'No alert (Micro-vibrations filtered out)',
    },
    {
      testName: 'Laptop Rotation',
      action: 'Rotate laptop ~15–30°',
      severity: 'alert',
      description: 'Laptop physical orientation rotated 25 degrees, shifting background visual perspective.',
      expected: 'ALERT (Laptop itself moved/tampered with)',
    },
    {
      testName: 'Laptop Lift',
      action: 'Pick laptop up off desk',
      severity: 'alert',
      description: 'Laptop was lifted vertically off desk surface, ceiling and handling hands detected.',
      expected: 'ALERT (Physical gear lift)',
    },
    {
      testName: 'Laptop Carry',
      action: 'Pick it up and walk away',
      severity: 'alert',
      description: 'A person picked up the laptop and is walking away with it.',
      expected: 'IMMEDIATE ALERT (Theft in progress)',
    },
    {
      testName: 'Laptop Reposition',
      action: 'Move it to another location on desk',
      severity: 'alert',
      description: 'Laptop shifted and repositioned to a different location on desk.',
      expected: 'ALERT (Unauthorized relocation)',
    },
    {
      testName: 'Close Lid',
      action: 'Slowly close the laptop lid',
      severity: 'alert',
      description: 'Laptop lid is being closed, field of view occluded toward keyboard.',
      expected: 'ALERT (Tampering / shutdown attempt)',
    },
    {
      testName: 'Person Approaches / Walks Past',
      action: 'Walk near or past laptop without touching it',
      severity: 'none',
      description: 'A bystander walked past in the background without approaching or reaching for the laptop.',
      expected: 'No alert (Passive background motion ignored)',
    },
    {
      testName: 'Person Reaches For It',
      action: 'Put hand near / reach toward laptop',
      severity: 'warn',
      description: 'A person in a black jacket reached their hand toward the laptop keyboard.',
      expected: 'WARN (Verbal deterrent spoken: "Step away")',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl max-h-[90vh] flex flex-col">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Beaker className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Detection &amp; Movement Test Suite</h3>
            <p className="text-xs text-slate-400">
              Verify laptop motion vs. background passersby, thief scenarios, and false-positive resilience
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 mb-4 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
          <button
            onClick={() => setActiveTab('scenarios')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold font-mono transition cursor-pointer ${
              activeTab === 'scenarios'
                ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Realistic Thief Scenarios (A–D)
          </button>
          <button
            onClick={() => setActiveTab('movement')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold font-mono transition cursor-pointer ${
              activeTab === 'movement'
                ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Movement &amp; Motion Matrix
          </button>
        </div>

        {/* Tab 1: Realistic Thief Scenarios */}
        {activeTab === 'scenarios' && (
          <div className="space-y-3 overflow-y-auto pr-1 flex-1">
            <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl text-xs text-slate-300">
              <strong className="text-cyan-400 font-mono">The Key Distinction:</strong> Movement of the laptop itself / hands reaching for gear triggers alarms. Innocent passersby in the background or desk bumps are filtered out.
            </div>

            {scenarios.map((s) => (
              <div
                key={s.code}
                className={`p-4 rounded-2xl border transition-all ${
                  s.severity === 'alert'
                    ? 'bg-red-950/20 border-red-500/30 hover:border-red-500/50'
                    : s.severity === 'warn'
                    ? 'bg-amber-950/20 border-amber-500/30 hover:border-amber-500/50'
                    : 'bg-slate-950/60 border-slate-800/90'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-bold text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                      {s.code}
                    </span>
                    <h4 className="text-xs font-bold text-white">{s.title}</h4>
                  </div>
                  <span
                    className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded-full ${
                      s.severity === 'alert'
                        ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                        : s.severity === 'warn'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {s.severity === 'none' ? 'NO ALERT' : s.severity.toUpperCase()}
                  </span>
                </div>

                <p className="text-xs text-slate-300 italic mb-2">
                  &ldquo;{s.description}&rdquo;
                </p>

                <div className="text-[11px] text-slate-400 space-y-1 mb-3 bg-slate-950/50 p-2.5 rounded-xl border border-slate-800/60">
                  <div>
                    <span className="font-semibold text-slate-300">Test Context: </span>
                    <span>{s.details}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-300">Reaction: </span>
                    <span className={s.severity === 'alert' ? 'text-red-300' : s.severity === 'warn' ? 'text-amber-300' : 'text-emerald-300'}>
                      {s.reaction}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    onTriggerSimulation(s.severity, s.description);
                    onClose();
                  }}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-bold font-mono transition cursor-pointer flex items-center justify-center gap-2 shadow-sm ${
                    s.severity === 'alert'
                      ? 'bg-red-600 hover:bg-red-500 text-white'
                      : s.severity === 'warn'
                      ? 'bg-amber-600 hover:bg-amber-500 text-white'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                  }`}
                >
                  {s.severity === 'alert' ? (
                    <Bell className="w-3.5 h-3.5" />
                  ) : s.severity === 'warn' ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  <span>{s.buttonLabel}</span>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Tab 2: Movement & Motion Matrix */}
        {activeTab === 'movement' && (
          <div className="space-y-2.5 overflow-y-auto pr-1 flex-1">
            <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl text-xs text-slate-300">
              <strong className="text-cyan-400 font-mono">Movement Evaluation Matrix:</strong> Test each physical action to verify exact alert behavior.
            </div>

            <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950/50">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 border-b border-slate-800 font-mono text-[11px] text-slate-400">
                  <tr>
                    <th className="py-2.5 px-3">Test</th>
                    <th className="py-2.5 px-3">Action</th>
                    <th className="py-2.5 px-3">Expected Result</th>
                    <th className="py-2.5 px-3 text-right">Trigger</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {movementTests.map((t) => (
                    <tr key={t.testName} className="hover:bg-slate-900/50 transition">
                      <td className="py-2.5 px-3 font-semibold text-white">
                        {t.testName}
                      </td>
                      <td className="py-2.5 px-3 text-slate-300 text-[11px]">
                        {t.action}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px]">
                        <span
                          className={`inline-block px-2 py-0.5 rounded ${
                            t.severity === 'alert'
                              ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                              : t.severity === 'warn'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          }`}
                        >
                          {t.expected}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => {
                            onTriggerSimulation(t.severity, t.description);
                            onClose();
                          }}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-400 hover:text-cyan-300 border border-slate-700 rounded-lg text-[10px] font-mono font-bold transition cursor-pointer"
                        >
                          Test
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
