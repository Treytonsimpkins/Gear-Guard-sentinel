import React, { useState, useEffect, useRef, useCallback } from 'react';
import { CameraFeed, CameraFeedRef } from './components/CameraFeed';
import { StatusHeader } from './components/StatusHeader';
import { ControlsPanel } from './components/ControlsPanel';
import { NtfySettings } from './components/NtfySettings';
import { EventLog } from './components/EventLog';
import { QRCodeModal } from './components/QRCodeModal';
import { SimulateTestModal } from './components/SimulateTestModal';
import { OwnerEnrollModal } from './components/OwnerEnrollModal';
import { PinPadModal } from './components/PinPadModal';
import { PinSettingsModal } from './components/PinSettingsModal';
import { HardwareSensorsCard } from './components/HardwareSensorsCard';
import { LockdownModal } from './components/LockdownModal';
import { ThumbnailModal } from './components/ThumbnailModal';
import { speechService } from './services/speech';
import { ntfyService } from './services/ntfy';
import { pinService } from './services/pinService';
import { motionDetector } from './services/motionDetector';
import { hardwareSensors } from './services/hardwareSensors';
import { Severity, SecurityEvent, AnalysisResponse, MaskZone } from './types';

export default function App() {
  const cameraRef = useRef<CameraFeedRef | null>(null);

  // Arm & Surveillance state
  const [isArmed, setIsArmed] = useState<boolean>(false);
  const [severity, setSeverity] = useState<Severity>('none');
  const [lastAnalysisTime, setLastAnalysisTime] = useState<number>(0);
  const [scanProgress, setScanProgress] = useState<number>(0);

  // Region of Interest (ROI) Masked Exclusion Zones
  const [maskedZones, setMaskedZones] = useState<MaskZone[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('gearguardian_masked_zones');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          return [];
        }
      }
    }
    return [];
  });

  // Security PIN states
  const [isPinPadModalOpen, setIsPinPadModalOpen] = useState<boolean>(false);
  const [pinPadAction, setPinPadAction] = useState<'disarm' | 'arm'>('disarm');
  const [isPinSettingsModalOpen, setIsPinSettingsModalOpen] = useState<boolean>(false);
  const [, setPinVersion] = useState<number>(0);
  const [isLockdownOpen, setIsLockdownOpen] = useState<boolean>(false);
  const [isThumbnailOpen, setIsThumbnailOpen] = useState<boolean>(false);

  // Baseline reference image ("Set the scene")
  const [baselineImage, setBaselineImage] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('gearguardian_baseline') || null;
    }
    return null;
  });
  const [baselineTime, setBaselineTime] = useState<number | null>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('gearguardian_baseline_time');
      return stored ? Number(stored) : null;
    }
    return null;
  });

  // Owner face profile whitelist recognition
  const [ownerImage, setOwnerImage] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('gearguardian_owner') || null;
    }
    return null;
  });
  const [ownerEnrolledTime, setOwnerEnrolledTime] = useState<number | null>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('gearguardian_owner_time');
      return stored ? Number(stored) : null;
    }
    return null;
  });
  const [isOwnerEnrollModalOpen, setIsOwnerEnrollModalOpen] = useState<boolean>(false);

  // Phone push (ntfy.sh) topic
  const [ntfyTopic, setNtfyTopic] = useState<string>(() => ntfyService.getStoredTopic());
  const [pushStatusMessage, setPushStatusMessage] = useState<string | null>(null);
  const [isTestingPush, setIsTestingPush] = useState<boolean>(false);

  // Audio settings
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Events & logs
  const [events, setEvents] = useState<SecurityEvent[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('gearguardian_events');
        if (stored) return JSON.parse(stored);
      } catch (e) {
        console.warn('Could not parse stored events:', e);
      }
    }
    return [];
  });
  const [latestEvent, setLatestEvent] = useState<SecurityEvent | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('gearguardian_events');
        if (stored) {
          const parsed = JSON.parse(stored);
          return parsed[0] || null;
        }
      } catch (e) {
        // ignore
      }
    }
    return null;
  });

  // Modals
  const [isQRModalOpen, setIsQRModalOpen] = useState<boolean>(false);
  const [isSimulateModalOpen, setIsSimulateModalOpen] = useState<boolean>(false);

  // Active analysis flag to prevent overlapping requests
  const isAnalyzingRef = useRef<boolean>(false);
  const previousFrameRef = useRef<string | null>(null);
  const [previousFrameState, setPreviousFrameState] = useState<string | null>(null);
  const loopTimerRef = useRef<NodeJS.Timeout | null>(null);
  const progressTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Save events to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('gearguardian_events', JSON.stringify(events.slice(0, 50)));
    }
  }, [events]);

  // Save masked zones to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('gearguardian_masked_zones', JSON.stringify(maskedZones));
    }
  }, [maskedZones]);

  const handleAddMaskZone = (zone: MaskZone) => {
    setMaskedZones((prev) => [...prev, zone]);
    speechService.speakTest('Exclusion zone added. Movement in this area will be ignored.');
  };

  const handleRemoveMaskZone = (id: string) => {
    setMaskedZones((prev) => prev.filter((z) => z.id !== id));
  };

  const handleClearMaskZones = () => {
    setMaskedZones([]);
  };

  // Topic change handler
  const handleTopicChange = (newTopic: string) => {
    setNtfyTopic(newTopic);
    ntfyService.setStoredTopic(newTopic);
  };

  // Toggle audio mute
  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    speechService.setMuted(nextMuted);
  };

  // "Set the scene" baseline capture
  const handleCaptureBaseline = () => {
    if (!cameraRef.current) return;
    const frame = cameraRef.current.captureFrame();
    if (!frame) {
      alert('Unable to capture frame. Please ensure camera is allowed and active.');
      return;
    }
    const now = Date.now();
    setBaselineImage(frame);
    setBaselineTime(now);
    localStorage.setItem('gearguardian_baseline', frame);
    localStorage.setItem('gearguardian_baseline_time', String(now));

    // Audio confirmation
    speechService.speakTest('Reference scene calibrated. Guardian ready.');
  };

  const handleClearBaseline = () => {
    setBaselineImage(null);
    setBaselineTime(null);
    localStorage.removeItem('gearguardian_baseline');
    localStorage.removeItem('gearguardian_baseline_time');
  };

  // Owner profile handlers
  const handleSaveOwner = (dataUrl: string) => {
    const now = Date.now();
    setOwnerImage(dataUrl);
    setOwnerEnrolledTime(now);
    localStorage.setItem('gearguardian_owner', dataUrl);
    localStorage.setItem('gearguardian_owner_time', String(now));
    speechService.speakOwnerWelcome('Owner profile registered.');
  };

  const handleClearOwner = () => {
    setOwnerImage(null);
    setOwnerEnrolledTime(null);
    localStorage.removeItem('gearguardian_owner');
    localStorage.removeItem('gearguardian_owner_time');
  };

  // Process verdict response according to severity rules
  const processVerdict = useCallback(
    async (verdict: AnalysisResponse, currentFrame?: string, previousFrame?: string) => {
      const now = Date.now();
      setSeverity(verdict.severity);
      setLastAnalysisTime(now);

      let spoken = false;
      let pushSent = false;
      let pushStatus = '';

      if (verdict.severity === 'warn') {
        // warn -> speak spoken warning out loud
        speechService.speakWarning('Hey — please step away from the belongings.');
        spoken = true;
      } else if (verdict.severity === 'alert') {
        // alert -> speak louder security alert, show red alarm, push phone notification
        speechService.speakAlert(verdict.description || 'Security alert. Item disturbed or removed.');
        spoken = true;

        // Push phone notification via ntfy.sh (throttled to max 1 per 10s)
        const pushRes = await ntfyService.sendAlertPush(ntfyTopic, verdict.description);
        if (pushRes.success) {
          pushSent = true;
          pushStatus = 'Phone alert pushed via ntfy.sh';
        } else if (pushRes.throttled) {
          pushStatus = 'Push throttled (10s cooldown)';
        } else {
          pushStatus = pushRes.error || 'Push notification failed';
        }
      }

      // Record event into history if warn or alert or baseline discrepancy
      const newEvent: SecurityEvent = {
        id: `event-${now}-${Math.random().toString(36).substring(2, 6)}`,
        timestamp: now,
        severity: verdict.severity,
        baselineDiscrepancy: verdict.baselineDiscrepancy,
        itemDisplaced: verdict.itemDisplaced,
        angleMoved: verdict.angleMoved,
        newPerson: verdict.newPerson,
        description: verdict.description,
        snapshot: currentFrame,
        previousSnapshot: previousFrame,
        spoken,
        pushSent,
        pushStatus,
      };

      setLatestEvent(newEvent);

      // Add to log if warn, alert, or baseline discrepancy
      if (verdict.severity === 'warn' || verdict.severity === 'alert' || verdict.baselineDiscrepancy || verdict.itemDisplaced) {
        setEvents((prev) => [newEvent, ...prev]);
      }
    },
    [ntfyTopic]
  );

  // Register physical hardware tripwires (Power cable unplug, Lid close, Acoustic spike)
  useEffect(() => {
    hardwareSensors.registerTripwire((reason, details) => {
      const currentFrame = cameraRef.current?.captureFrame() || undefined;
      processVerdict(
        {
          severity: 'alert',
          itemDisplaced: true,
          description: `HARDWARE TRIPWIRE [${reason}]: ${details}`,
        },
        currentFrame
      );
    });
  }, [processVerdict]);

  useEffect(() => {
    hardwareSensors.setArmed(isArmed);
  }, [isArmed]);

  // Core 3-second surveillance frame analysis
  const executeAnalysisCycle = useCallback(async () => {
    if (!isArmed) return;
    if (isAnalyzingRef.current) {
      // Previous cycle still resolving, skip to maintain cadence
      return;
    }

    if (!cameraRef.current) return;
    const currentFrame = cameraRef.current.captureFrame();
    if (!currentFrame) {
      console.warn('Could not extract frame from camera feed.');
      return;
    }

    isAnalyzingRef.current = true;
    const previousFrame = previousFrameRef.current;

    // Fast local motion gating: if scene is 100% stationary outside masked zones
    if (previousFrame && latestEvent?.severity === 'none') {
      const motionScore = await motionDetector.getMotionScore(currentFrame, maskedZones);
      if (motionScore < 2.0) {
        // Scene is completely still outside masked exclusion zones
        previousFrameRef.current = currentFrame;
        setPreviousFrameState(currentFrame);
        isAnalyzingRef.current = false;
        return;
      }
    }

    try {
      const response = await fetch('/api/analyze-frame', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentImage: currentFrame,
          previousImage: previousFrame || undefined,
          baselineImage: baselineImage || undefined,
          ownerImage: ownerImage || undefined,
          maskedZones: maskedZones.length > 0 ? maskedZones : undefined,
        }),
      });

      if (!response.ok) {
        console.warn(`Analysis server returned HTTP ${response.status}`);
        return;
      }

      const data: AnalysisResponse = await response.json();
      await processVerdict(data, currentFrame, previousFrame || undefined);

      // Update previous frame for next 3-second comparison
      previousFrameRef.current = currentFrame;
      setPreviousFrameState(currentFrame);
    } catch (err: any) {
      console.warn('Frame analysis cycle error (recovered):', err?.message);
      // Fallback on error: treat as none as requested
      setSeverity('none');
    } finally {
      isAnalyzingRef.current = false;
    }
  }, [isArmed, baselineImage, ownerImage, processVerdict]);

  // Main monitoring loop every 3 seconds
  useEffect(() => {
    if (!isArmed) {
      setSeverity('none');
      setScanProgress(0);
      if (loopTimerRef.current) clearInterval(loopTimerRef.current);
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
      return;
    }

    // Immediate first scan upon arming
    executeAnalysisCycle();

    // 3-second cycle timer
    const INTERVAL_MS = 3000;
    const startCycle = Date.now();
    let currentCycleStart = startCycle;

    loopTimerRef.current = setInterval(() => {
      currentCycleStart = Date.now();
      executeAnalysisCycle();
    }, INTERVAL_MS);

    // High frequency progress ticker for HUD animation (every 100ms)
    progressTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - currentCycleStart;
      const pct = Math.min(100, (elapsed / INTERVAL_MS) * 100);
      setScanProgress(pct);
    }, 100);

    return () => {
      if (loopTimerRef.current) clearInterval(loopTimerRef.current);
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    };
  }, [isArmed, executeAnalysisCycle]);

  const executeDisarm = useCallback(() => {
    setIsArmed(false);
    setSeverity('none');
    motionDetector.reset();
    speechService.speakTest('Gear Guardian disarmed.');
  }, []);

  const executeArm = useCallback(() => {
    setIsArmed(true);
    motionDetector.reset();
    speechService.playTone('warn');
    speechService.speakTest('Gear Guardian armed. Monitoring belongings.');
  }, []);

  // Toggle arming (PIN challenge if enabled)
  const handleToggleArm = useCallback(() => {
    if (isArmed) {
      // Disarm requested
      if (pinService.isPinRequiredToDisarm()) {
        setPinPadAction('disarm');
        setIsPinPadModalOpen(true);
      } else {
        executeDisarm();
      }
    } else {
      // Arm requested
      if (pinService.isPinRequiredToArm()) {
        setPinPadAction('arm');
        setIsPinPadModalOpen(true);
      } else {
        executeArm();
      }
    }
  }, [isArmed, executeDisarm, executeArm]);

  const handlePinSuccess = () => {
    if (pinPadAction === 'disarm') {
      executeDisarm();
    } else {
      executeArm();
    }
  };

  // Keyboard shortcut listener for spacebar / 'a' key to toggle arming
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is actively typing in an input or textarea
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (e.code === 'Space' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        handleToggleArm();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleToggleArm]);

  // Test push notification manually
  const handleTestPush = async () => {
    setIsTestingPush(true);
    setPushStatusMessage('Sending test push to phone...');
    try {
      const res = await ntfyService.sendAlertPush(
        ntfyTopic,
        'TEST ALERT: A person in a black hoodie was detected near your laptop!',
        true // force bypass throttle for manual user test
      );

      if (res.success) {
        setPushStatusMessage('✅ Test push delivered to your phone!');
      } else {
        setPushStatusMessage(`❌ ${res.error || 'Failed to send'}`);
      }
    } catch (err: any) {
      setPushStatusMessage(`❌ Error: ${err.message}`);
    } finally {
      setIsTestingPush(false);
      setTimeout(() => setPushStatusMessage(null), 5000);
    }
  };

  // Test Voice Warning out loud
  const handleTestVoice = () => {
    speechService.speakAlert('Security alert. Step away now.');
  };

  // Simulation handler for testing
  const handleTriggerSimulation = (simSeverity: Severity, simDescription: string) => {
    const currentFrame = cameraRef.current?.captureFrame() || undefined;
    processVerdict({ severity: simSeverity, description: simDescription }, currentFrame);
  };

  const handleClearEvents = () => {
    if (confirm('Clear incident history?')) {
      setEvents([]);
      localStorage.removeItem('gearguardian_events');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Header */}
      <StatusHeader
        isArmed={isArmed}
        severity={severity}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onOpenQR={() => setIsQRModalOpen(true)}
        onOpenSimulate={() => setIsSimulateModalOpen(true)}
        onOpenPinSettings={() => setIsPinSettingsModalOpen(true)}
        onOpenLockdown={() => setIsLockdownOpen(true)}
        onOpenThumbnail={() => setIsThumbnailOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Top Split: Live Camera Feed (Left) & Controls Panel (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Live Camera Feed */}
          <div className="lg:col-span-7 space-y-3">
            <CameraFeed
              ref={cameraRef}
              isArmed={isArmed}
              severity={severity}
              lastAnalysisTime={lastAnalysisTime}
              scanProgress={scanProgress}
              onToggleArm={handleToggleArm}
              maskedZones={maskedZones}
              onAddMaskZone={handleAddMaskZone}
              onRemoveMaskZone={handleRemoveMaskZone}
              onClearMaskZones={handleClearMaskZones}
            />

            {/* Live Explanatory Bar */}
            <div className="p-3.5 bg-slate-900/60 border border-slate-800/80 rounded-2xl flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${isArmed ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
                <span>
                  {isArmed
                    ? 'Gemini 3.8 Flash evaluating frame every 3s'
                    : 'Webcam ready. Click "ARM GUARDIAN" or press Spacebar.'}
                </span>
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-slate-500">
                  Shortcut: <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-300">Space</kbd> or <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-300">A</kbd>
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Armed controls & Baseline scene */}
          <div className="lg:col-span-5 space-y-4">
            <ControlsPanel
              isArmed={isArmed}
              onToggleArm={handleToggleArm}
              baselineImage={baselineImage}
              baselineTime={baselineTime}
              onCaptureBaseline={handleCaptureBaseline}
              onClearBaseline={handleClearBaseline}
              ownerImage={ownerImage}
              ownerEnrolledTime={ownerEnrolledTime}
              onEnrollOwner={() => setIsOwnerEnrollModalOpen(true)}
              onClearOwner={handleClearOwner}
              latestEvent={latestEvent}
              severity={severity}
              onTestVoice={handleTestVoice}
              onOpenPinSettings={() => setIsPinSettingsModalOpen(true)}
              previousSnapshot={previousFrameState}
              maskedZonesCount={maskedZones.length}
            />
          </div>
        </div>

        {/* Hardware Sensor Amplifiers (AC Power Disconnect, Lid Closure, Acoustic Spikes) */}
        <HardwareSensorsCard isArmed={isArmed} />

        {/* Bottom Split: Phone Push (ntfy.sh) Settings & Incident Timeline Log */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <NtfySettings
              topic={ntfyTopic}
              onTopicChange={handleTopicChange}
              onOpenQR={() => setIsQRModalOpen(true)}
              onTestPush={handleTestPush}
              isTestingPush={isTestingPush}
              pushStatusMessage={pushStatusMessage}
            />
          </div>

          <div className="lg:col-span-7">
            <EventLog
              events={events}
              onClearEvents={handleClearEvents}
              baselineSnapshot={baselineImage}
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-4 px-6 text-center text-xs text-slate-600">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Gear Guardian &bull; AI Eyewitness Security for Laptops &amp; Backpacks</span>
          <span className="font-mono text-[11px]">Web Speech API &bull; Gemini Multimodal Vision &bull; ntfy.sh</span>
        </div>
      </footer>

      {/* QR Code Subscription Modal */}
      <QRCodeModal
        isOpen={isQRModalOpen}
        onClose={() => setIsQRModalOpen(false)}
        topicUrl={ntfyService.getTopicUrl(ntfyTopic)}
        topic={ntfyTopic}
      />

      {/* Scenario Simulator Modal */}
      <SimulateTestModal
        isOpen={isSimulateModalOpen}
        onClose={() => setIsSimulateModalOpen(false)}
        onTriggerSimulation={handleTriggerSimulation}
      />

      {/* Owner Face Whitelist Enrollment Modal */}
      <OwnerEnrollModal
        isOpen={isOwnerEnrollModalOpen}
        onClose={() => setIsOwnerEnrollModalOpen(false)}
        onCaptureFrame={() => cameraRef.current?.captureFrame() || null}
        onSaveOwner={handleSaveOwner}
        existingOwnerImage={ownerImage}
      />

      {/* Security PIN Pad Modal (Disarm & Arm Challenge) */}
      <PinPadModal
        isOpen={isPinPadModalOpen}
        onClose={() => setIsPinPadModalOpen(false)}
        onSuccess={handlePinSuccess}
        actionType={pinPadAction}
      />

      {/* Security PIN Settings Modal */}
      <PinSettingsModal
        isOpen={isPinSettingsModalOpen}
        onClose={() => setIsPinSettingsModalOpen(false)}
        onPinUpdated={() => setPinVersion((v) => v + 1)}
      />

      {/* Full-Screen Kiosk Lockdown Modal */}
      <LockdownModal
        isOpen={isLockdownOpen}
        onClose={() => setIsLockdownOpen(false)}
        isArmed={isArmed}
        severity={severity}
        latestEvent={latestEvent}
        onDisarm={() => {
          setIsArmed(false);
          setSeverity('none');
          speechService.speakTest('System disarmed.');
        }}
        onOpenPinPad={() => {
          setPinPadAction('disarm');
          setIsPinPadModalOpen(true);
        }}
      />

      {/* Devpost / Hackathon Showcase Thumbnail Generator */}
      <ThumbnailModal
        isOpen={isThumbnailOpen}
        onClose={() => setIsThumbnailOpen(false)}
      />
    </div>
  );
}
