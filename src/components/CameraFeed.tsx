import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import { Camera, CameraOff, RefreshCw, Shield, AlertTriangle, ShieldAlert, Scan, Radio, EyeOff, Crosshair, Plus, Trash2, Check, X, Sun, Moon, Sliders, Sparkles } from 'lucide-react';
import { Severity, MaskZone } from '../types';
import { autoExposure, LuminanceTelemetry } from '../services/autoExposure';

export interface CameraFeedRef {
  captureFrame: () => string | null;
}

interface CameraFeedProps {
  isArmed: boolean;
  severity: Severity;
  lastAnalysisTime: number;
  scanProgress: number; // 0 to 100 for the 3s cycle
  onToggleArm?: () => void;
  onSnapshotCapture?: (dataUrl: string) => void;
  maskedZones: MaskZone[];
  onAddMaskZone: (zone: MaskZone) => void;
  onRemoveMaskZone: (id: string) => void;
  onClearMaskZones: () => void;
}

export const CameraFeed = forwardRef<CameraFeedRef, CameraFeedProps>(({
  isArmed,
  severity,
  lastAnalysisTime,
  scanProgress,
  onToggleArm,
  maskedZones,
  onAddMaskZone,
  onRemoveMaskZone,
  onClearMaskZones,
}, ref) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');

  // ROI Exclusion Masking State
  const [isEditingMasks, setIsEditingMasks] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [currentDrag, setCurrentDrag] = useState<{ x: number; y: number } | null>(null);

  // Auto-Exposure & Low-Light Enhancement states
  const [lumaTelemetry, setLumaTelemetry] = useState<LuminanceTelemetry>(autoExposure.getTelemetry());
  const [isAutoExposure, setIsAutoExposure] = useState<boolean>(autoExposure.isAutoExposureEnabled());
  const [isNightBoost, setIsNightBoost] = useState<boolean>(autoExposure.isNightBoostEnabled());
  const [manualEv, setManualEv] = useState<number>(autoExposure.getManualEvOffset());
  const [showExposureMenu, setShowExposureMenu] = useState<boolean>(false);

  // Start webcam
  const startCamera = async (deviceId?: string) => {
    setIsInitializing(true);
    setCameraError(null);

    // Stop any existing stream
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Webcam API is not supported in this browser.');
      }

      const constraints: MediaStreamConstraints = {
        video: deviceId
          ? { deviceId: { exact: deviceId } }
          : {
              facingMode: 'user',
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
        audio: false,
      };

      const newStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(newStream);
      setHasPermission(true);

      const videoTrack = newStream.getVideoTracks()[0];
      if (videoTrack) {
        autoExposure.negotiateHardwareExposure(videoTrack);
      }

      if (videoRef.current) {
        videoRef.current.srcObject = newStream;
        await videoRef.current.play().catch((err) => {
          console.warn('Video play interrupted or muted required:', err);
        });
      }

      // Enumerate devices for camera switching
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = allDevices.filter((d) => d.kind === 'videoinput');
      setDevices(videoDevices);
      if (!selectedDeviceId && videoDevices.length > 0) {
        setSelectedDeviceId(videoDevices[0].deviceId);
      }
    } catch (err: any) {
      console.error('Camera initialization error:', err);
      setHasPermission(false);
      setCameraError(err?.message || 'Unable to access camera. Please allow webcam permission.');
    } finally {
      setIsInitializing(false);
    }
  };

  useEffect(() => {
    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Auto-Exposure & Real-time Scene Luminance Metering Loop (~4 Hz)
  useEffect(() => {
    if (!hasPermission) return;

    const interval = setInterval(() => {
      if (videoRef.current) {
        const telemetry = autoExposure.analyzeFrame(videoRef.current);
        setLumaTelemetry(telemetry);
      }
    }, 250);

    return () => clearInterval(interval);
  }, [hasPermission]);

  const handleToggleAutoExposure = () => {
    const next = !isAutoExposure;
    setIsAutoExposure(next);
    autoExposure.setAutoExposureEnabled(next);
    setLumaTelemetry(autoExposure.getTelemetry());
  };

  const handleToggleNightBoost = () => {
    const next = !isNightBoost;
    setIsNightBoost(next);
    autoExposure.setNightBoostEnabled(next);
    setLumaTelemetry(autoExposure.getTelemetry());
  };

  const handleEvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setManualEv(val);
    autoExposure.setManualEvOffset(val);
    setLumaTelemetry(autoExposure.getTelemetry());
  };

  const handleDeviceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newId = e.target.value;
    setSelectedDeviceId(newId);
    startCamera(newId);
  };

  // Expose captureFrame & getPulseTelemetry to parent
  useImperativeHandle(ref, () => ({
    captureFrame: (): string | null => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2) {
        return null;
      }

      // Scaled capture size: 960x540 for razor-sharp facial details, hand gestures, and vision accuracy
      const width = 960;
      const height = Math.round((video.videoHeight / (video.videoWidth || 1)) * width) || 540;

      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      // Apply auto-exposure & low-light gain enhancement to snapshot for AI vision
      autoExposure.applyToCanvasContext(ctx);
      ctx.drawImage(video, 0, 0, width, height);
      ctx.filter = 'none'; // reset filter so mask overlays aren't altered

      // If user configured masked exclusion zones, draw hatched mask overlay and label on frame
      if (maskedZones && maskedZones.length > 0) {
        ctx.save();
        for (const zone of maskedZones) {
          const zx = (Math.min(zone.x, zone.x + zone.width) / 100) * width;
          const zy = (Math.min(zone.y, zone.y + zone.height) / 100) * height;
          const zw = (Math.abs(zone.width) / 100) * width;
          const zh = (Math.abs(zone.height) / 100) * height;

          // Darkened semi-transparent overlay
          ctx.fillStyle = 'rgba(15, 23, 42, 0.70)';
          ctx.fillRect(zx, zy, zw, zh);

          // Diagonal hatched warning lines
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
          ctx.lineWidth = 2;
          const step = 20;
          for (let lineX = -zh; lineX < zw; lineX += step) {
            ctx.beginPath();
            ctx.moveTo(zx + Math.max(0, lineX), zy + Math.max(0, -lineX));
            ctx.lineTo(zx + Math.min(zw, lineX + zh), zy + Math.min(zh, zh - Math.max(0, lineX + zh - zw)));
            ctx.stroke();
          }

          // Border
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 3;
          ctx.setLineDash([8, 6]);
          ctx.strokeRect(zx, zy, zw, zh);

          // Label
          ctx.fillStyle = '#f59e0b';
          ctx.font = 'bold 14px monospace';
          ctx.fillText(`[MASKED IGNORE ZONE: ${zone.label || 'DOOR/HALLWAY'}]`, zx + 8, zy + 22);
        }
        ctx.restore();
      }

      // Export as high quality JPEG
      return canvas.toDataURL('image/jpeg', 0.90);
    },
  }));

  // Border & Glow styling based on current severity & armed status
  const getFeedBorder = () => {
    if (isEditingMasks) return 'border-amber-400 shadow-amber-500/25 ring-4 ring-amber-400/20';
    if (severity === 'alert') return 'border-red-500 shadow-red-500/30 ring-4 ring-red-500/20';
    if (severity === 'warn') return 'border-amber-400 shadow-amber-400/25 ring-4 ring-amber-400/20';
    if (isArmed) return 'border-emerald-500 shadow-emerald-500/15';
    return 'border-slate-800';
  };

  // Coordinate calculation relative to video container
  const getRelativeCoords = (clientX: number, clientY: number) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    return { x, y };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isEditingMasks) return;
    const coords = getRelativeCoords(e.clientX, e.clientY);
    setDragStart(coords);
    setCurrentDrag(coords);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragStart) return;
    const coords = getRelativeCoords(e.clientX, e.clientY);
    setCurrentDrag(coords);
  };

  const handleMouseUp = () => {
    if (!dragStart || !currentDrag) return;
    const minX = Math.min(dragStart.x, currentDrag.x);
    const minY = Math.min(dragStart.y, currentDrag.y);
    const width = Math.abs(currentDrag.x - dragStart.x);
    const height = Math.abs(currentDrag.y - dragStart.y);

    // Only add if at least 4% size
    if (width >= 4 && height >= 4) {
      onAddMaskZone({
        id: `mask-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        x: Math.round(minX),
        y: Math.round(minY),
        width: Math.round(width),
        height: Math.round(height),
        label: `Ignore Zone ${maskedZones.length + 1}`,
      });
    }

    setDragStart(null);
    setCurrentDrag(null);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isEditingMasks || e.touches.length === 0) return;
    const touch = e.touches[0];
    const coords = getRelativeCoords(touch.clientX, touch.clientY);
    setDragStart(coords);
    setCurrentDrag(coords);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!dragStart || e.touches.length === 0) return;
    const touch = e.touches[0];
    const coords = getRelativeCoords(touch.clientX, touch.clientY);
    setCurrentDrag(coords);
  };

  const handleTouchEnd = () => {
    handleMouseUp();
  };

  return (
    <div className="relative rounded-2xl overflow-hidden bg-slate-950 border-2 transition-all duration-300 shadow-2xl flex flex-col">
      {/* Hidden canvas for taking snapshot frames */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Main Video Screen */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`relative aspect-video w-full bg-slate-900 overflow-hidden select-none ${
          isEditingMasks ? 'cursor-crosshair' : ''
        } ${getFeedBorder()}`}
      >
        {/* Live Video Feed with Real-time Auto-Exposure Filter */}
        <video
          ref={videoRef}
          playsInline
          autoPlay
          muted
          style={{
            filter: autoExposure.getFilterStyle(),
            transition: 'filter 0.3s ease-out',
          }}
          className={`w-full h-full object-cover transition-opacity duration-300 pointer-events-none ${
            hasPermission ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Mask Editing Top Toolbar */}
        {isEditingMasks && (
          <div className="absolute top-3 inset-x-3 z-40 bg-slate-950/95 backdrop-blur-md p-2.5 rounded-xl border border-amber-500/70 shadow-2xl flex flex-wrap items-center justify-between gap-2 text-xs animate-in fade-in slide-in-from-top-2 duration-150">
            <div className="flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-amber-400 shrink-0 animate-spin" />
              <span className="font-bold text-amber-300">ROI Mask Mode:</span>
              <span className="text-slate-300 text-[11px] hidden md:inline">
                Click &amp; drag on camera to mark doors or hallways to ignore
              </span>
            </div>

            <div className="flex items-center gap-1.5 font-mono text-[11px]">
              <button
                type="button"
                onClick={() =>
                  onAddMaskZone({
                    id: `mask-${Date.now()}`,
                    x: 65,
                    y: 0,
                    width: 35,
                    height: 65,
                    label: 'Door / Hallway',
                  })
                }
                className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded border border-amber-500/40 transition cursor-pointer flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>+ Door Preset</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onAddMaskZone({
                    id: `mask-${Date.now()}`,
                    x: 70,
                    y: 0,
                    width: 30,
                    height: 100,
                    label: 'Busy Hallway',
                  })
                }
                className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded border border-amber-500/40 transition cursor-pointer flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>+ Hallway Preset</span>
              </button>
              {maskedZones.length > 0 && (
                <button
                  type="button"
                  onClick={onClearMaskZones}
                  className="px-2 py-1 bg-red-950 hover:bg-red-900 text-red-300 rounded border border-red-800 transition cursor-pointer"
                >
                  Clear All
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsEditingMasks(false)}
                className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded shadow transition cursor-pointer flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Done</span>
              </button>
            </div>
          </div>
        )}

        {/* Render Masked Exclusion Zones */}
        {maskedZones.map((zone) => (
          <div
            key={zone.id}
            style={{
              left: `${zone.x}%`,
              top: `${zone.y}%`,
              width: `${zone.width}%`,
              height: `${zone.height}%`,
            }}
            className={`absolute z-25 border-2 border-dashed border-amber-400/90 bg-amber-500/20 backdrop-blur-[1px] rounded transition-all group ${
              isEditingMasks ? 'ring-2 ring-amber-400/60 shadow-lg' : 'pointer-events-none'
            }`}
          >
            {/* Caution stripes pattern */}
            <div className="absolute inset-0 opacity-25 pointer-events-none bg-[repeating-linear-gradient(45deg,#f59e0b,#f59e0b_10px,transparent_10px,transparent_20px)]" />

            {/* Label badge */}
            <div className="absolute top-1 left-1 flex items-center gap-1 bg-slate-950/90 text-amber-400 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border border-amber-500/60 shadow">
              <EyeOff className="w-2.5 h-2.5" />
              <span>{zone.label || 'IGNORED'}</span>
            </div>

            {/* Delete button when editing */}
            {isEditingMasks && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveMaskZone(zone.id);
                }}
                className="absolute top-1 right-1 p-1 bg-red-600 hover:bg-red-500 text-white rounded shadow transition cursor-pointer z-30"
                title="Delete this exclusion zone"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}

        {/* Live Drag Preview Box */}
        {dragStart && currentDrag && (
          <div
            style={{
              left: `${Math.min(dragStart.x, currentDrag.x)}%`,
              top: `${Math.min(dragStart.y, currentDrag.y)}%`,
              width: `${Math.abs(currentDrag.x - dragStart.x)}%`,
              height: `${Math.abs(currentDrag.y - dragStart.y)}%`,
            }}
            className="absolute z-35 border-2 border-dashed border-cyan-400 bg-cyan-500/25 pointer-events-none rounded flex items-center justify-center font-mono text-xs font-bold text-white shadow-xl"
          >
            <span className="bg-black/80 px-2 py-0.5 rounded border border-cyan-400 text-[10px]">
              NEW IGNORE ZONE
            </span>
          </div>
        )}

        {/* Loading / Initializing State */}
        {isInitializing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 text-slate-300 z-20">
            <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin mb-3" />
            <p className="text-sm font-medium">Connecting to webcam...</p>
            <p className="text-xs text-slate-500 mt-1">Please accept camera permissions when prompted</p>
          </div>
        )}

        {/* Error / Permission Denied State */}
        {!isInitializing && hasPermission === false && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-950/95 z-20">
            <div className="p-3 bg-red-500/10 text-red-400 rounded-2xl mb-3 border border-red-500/20">
              <CameraOff className="w-8 h-8" />
            </div>
            <h4 className="text-base font-bold text-white mb-1">Camera Access Blocked</h4>
            <p className="text-xs text-slate-400 max-w-sm mb-4 leading-relaxed">
              {cameraError || 'Gear Guardian needs camera access to monitor your laptop and backpack.'}
            </p>
            <button
              onClick={() => startCamera(selectedDeviceId)}
              className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold rounded-xl transition flex items-center gap-2 shadow-lg shadow-cyan-600/20"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Try Again
            </button>
          </div>
        )}

        {/* HUD Elements & Tactical Overlays */}
        {hasPermission && (
          <>
            {/* Subtle Security Grid Pattern */}
            <div className="absolute inset-0 pointer-events-none security-grid opacity-30" />

            {/* Cyber Reticle Corner Accents */}
            <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-cyan-400/80 pointer-events-none" />
            <div className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-cyan-400/80 pointer-events-none" />
            <div className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-cyan-400/80 pointer-events-none" />
            <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-cyan-400/80 pointer-events-none" />

            {/* Center target crosshair when armed */}
            {isArmed && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
                <div className="w-24 h-24 rounded-full border border-dashed border-cyan-400 flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-cyan-400" />
                </div>
              </div>
            )}

            {/* Active Scanline Animation when armed */}
            {isArmed && (
              <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_12px_rgba(34,211,238,0.8)] animate-scanline pointer-events-none z-10" />
            )}

            {/* Top Left Status Badge */}
            <div className="absolute top-3 left-3 z-20 flex items-center gap-2 bg-slate-950/80 backdrop-blur-md px-2.5 py-1.5 rounded-lg border border-slate-700/60 shadow-lg">
              <span className="relative flex h-2.5 w-2.5">
                {isArmed ? (
                  <>
                    <span
                      className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                        severity === 'alert'
                          ? 'bg-red-500'
                          : severity === 'warn'
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                      }`}
                    />
                    <span
                      className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                        severity === 'alert'
                          ? 'bg-red-500'
                          : severity === 'warn'
                          ? 'bg-amber-400'
                          : 'bg-emerald-500'
                      }`}
                    />
                  </>
                ) : (
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-slate-500" />
                )}
              </span>

              <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-slate-200">
                {severity === 'alert'
                  ? 'CRITICAL ALERT'
                  : severity === 'warn'
                  ? 'WARNING'
                  : isArmed
                  ? 'WATCHING GEAR'
                  : 'STANDBY'}
              </span>
            </div>

            {/* Top Right Scan Progress / FPS / Timestamp */}
            <div className="absolute top-3 right-3 z-20 flex items-center gap-2 bg-slate-950/80 backdrop-blur-md px-2.5 py-1.5 rounded-lg border border-slate-700/60 text-[11px] font-mono text-slate-300">
              {isArmed ? (
                <div className="flex items-center gap-2">
                  <Scan className="w-3 h-3 text-cyan-400 animate-pulse" />
                  <span className="text-slate-400">Scan:</span>
                  <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-cyan-400 transition-all duration-100 ease-linear rounded-full"
                      style={{ width: `${Math.min(100, Math.max(0, scanProgress))}%` }}
                    />
                  </div>
                  <span className="text-cyan-400 font-bold">3s</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-slate-400">
                  <Radio className="w-3 h-3 text-slate-500" />
                  <span>DISARMED</span>
                </div>
              )}
            </div>

            {/* Real-time Ambient Lighting & Auto-Exposure Status Pill */}
            <div className="absolute top-12 right-3 z-20 hidden sm:flex items-center gap-2 bg-slate-950/85 backdrop-blur-md px-2.5 py-1.5 rounded-lg border border-slate-700/60 shadow-lg font-mono text-[11px] text-slate-300">
              {lumaTelemetry.lightingCondition === 'pitch_dark' || lumaTelemetry.lightingCondition === 'low_light' ? (
                <Moon className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-cyan-400" />
              )}
              <span className="text-slate-400">Luma:</span>
              <span className="font-bold text-white">{lumaTelemetry.averageLuma}</span>
              {lumaTelemetry.currentGain > 1.05 && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800 font-bold">
                  +{lumaTelemetry.currentGain}x Auto-Gain
                </span>
              )}
              {isNightBoost && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800 font-bold">
                  Night Boost
                </span>
              )}
            </div>

            {/* Bottom Flashing Banner on Alert / Warning */}
            {severity === 'alert' && (
              <div className="absolute bottom-0 inset-x-0 bg-red-600/90 backdrop-blur-md px-4 py-2 flex items-center justify-between text-white text-xs font-bold animate-pulse z-20 border-t border-red-400">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4" />
                  <span>SECURITY BREACH DETECTED &mdash; WARNING INTRUDER &amp; PUSHING PHONE ALERT</span>
                </div>
                <span className="font-mono text-[10px] bg-red-800 px-2 py-0.5 rounded uppercase">URGENT</span>
              </div>
            )}

            {severity === 'warn' && (
              <div className="absolute bottom-0 inset-x-0 bg-amber-500/90 backdrop-blur-md px-4 py-2 flex items-center justify-between text-slate-950 text-xs font-bold z-20 border-t border-amber-300">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  <span>SUSPICIOUS PROXIMITY &mdash; SPEAKING VERBAL WARNING</span>
                </div>
                <span className="font-mono text-[10px] bg-amber-300/80 px-2 py-0.5 rounded uppercase">WARN</span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Bar: Camera Device Switcher & Quick Camera Info */}
      <div className="px-4 py-2.5 bg-slate-900/90 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Camera className="w-3.5 h-3.5 text-slate-400" />
          <span className="hidden sm:inline">Camera Source:</span>
          {devices.length > 1 ? (
            <select
              value={selectedDeviceId}
              onChange={handleDeviceChange}
              className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg px-2 py-1 outline-none focus:border-cyan-500 cursor-pointer"
            >
              {devices.map((device, index) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label || `Camera ${index + 1}`}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-slate-300 font-mono text-[11px]">
              {devices[0]?.label || 'Default Webcam (Active)'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px]">
          {/* Mask Ignore Zones (ROI) Toggle Button */}
          <button
            type="button"
            onClick={() => setIsEditingMasks(!isEditingMasks)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-sm ${
              isEditingMasks
                ? 'bg-amber-500 text-slate-950 font-bold shadow-amber-500/20'
                : maskedZones.length > 0
                ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
            }`}
            title="Click to draw or edit exclusion zones (e.g. swinging door or hallway) where motion should be ignored"
          >
            <EyeOff className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {isEditingMasks
                ? 'Done Masking'
                : maskedZones.length > 0
                ? `Masked Zones (${maskedZones.length})`
                : 'Mask Ignore Area'}
            </span>
          </button>

          {/* Exposure & Low-Light Control Button & Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowExposureMenu(!showExposureMenu)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-sm ${
                showExposureMenu
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow-cyan-500/20'
                  : isNightBoost
                  ? 'bg-purple-950 text-purple-300 border border-purple-800'
                  : lumaTelemetry.currentGain > 1.05
                  ? 'bg-slate-800 text-amber-300 border border-amber-500/40'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
              }`}
              title="Adjust auto-exposure and low-light enhancement"
            >
              {isNightBoost ? (
                <Moon className="w-3.5 h-3.5 text-purple-400" />
              ) : lumaTelemetry.currentGain > 1.05 ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-cyan-400" />
              )}
              <span>
                {isNightBoost
                  ? 'Night Boost'
                  : isAutoExposure
                  ? `Auto-Exp (${lumaTelemetry.currentGain}x)`
                  : 'Exp: Off'}
              </span>
            </button>

            {/* Exposure Dropdown Popover */}
            {showExposureMenu && (
              <div className="absolute bottom-full right-0 mb-2 w-72 bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-2xl p-4 shadow-2xl z-50 space-y-3 font-sans text-xs animate-in fade-in slide-in-from-bottom-2 duration-150">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-1.5 font-bold text-white font-mono text-xs">
                    <Sun className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Low-Light &amp; Exposure</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowExposureMenu(false)}
                    className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Real-time Luma Gauge */}
                <div className="space-y-1 font-mono text-[11px]">
                  <div className="flex justify-between text-slate-400">
                    <span>Scene Ambient Luma</span>
                    <span className="text-white font-bold">
                      {lumaTelemetry.averageLuma} / 255 (
                      {lumaTelemetry.lightingCondition === 'pitch_dark'
                        ? 'Pitch Dark'
                        : lumaTelemetry.lightingCondition === 'low_light'
                        ? 'Low Light'
                        : lumaTelemetry.lightingCondition === 'dim'
                        ? 'Dim Room'
                        : 'Optimal'}
                      )
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-200 rounded-full ${
                        lumaTelemetry.lightingCondition === 'pitch_dark'
                          ? 'bg-rose-500'
                          : lumaTelemetry.lightingCondition === 'low_light'
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                      }`}
                      style={{ width: `${Math.min(100, (lumaTelemetry.averageLuma / 255) * 100)}%` }}
                    />
                  </div>
                </div>

                {/* Auto-Exposure Toggle */}
                <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-slate-800">
                  <div>
                    <div className="font-semibold text-white">Dynamic Auto-Exposure</div>
                    <div className="text-[10px] text-slate-400">Adapts brightness automatically in dim light</div>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleAutoExposure}
                    className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold transition cursor-pointer ${
                      isAutoExposure
                        ? 'bg-cyan-500 text-slate-950 shadow-sm'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {isAutoExposure ? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* Night Boost Toggle */}
                <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950 border border-slate-800">
                  <div>
                    <div className="font-semibold text-white flex items-center gap-1.5">
                      <span>Night Boost</span>
                      <Sparkles className="w-3 h-3 text-purple-400" />
                    </div>
                    <div className="text-[10px] text-slate-400">Extreme +1.55x high-gain sensitivity</div>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleNightBoost}
                    className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold transition cursor-pointer ${
                      isNightBoost
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {isNightBoost ? 'ACTIVE' : 'OFF'}
                  </button>
                </div>

                {/* Manual EV Offset Slider */}
                <div className="space-y-1.5 p-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px]">
                  <div className="flex justify-between text-slate-300">
                    <span>Manual EV Offset</span>
                    <span className="text-cyan-400 font-bold">{manualEv > 0 ? `+${manualEv.toFixed(1)}` : manualEv.toFixed(1)} EV</span>
                  </div>
                  <input
                    type="range"
                    min="-1.0"
                    max="2.5"
                    step="0.2"
                    value={manualEv}
                    onChange={handleEvChange}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] text-slate-500">
                    <span>-1.0 (Darker)</span>
                    <button
                      type="button"
                      onClick={() => {
                        setManualEv(0);
                        autoExposure.setManualEvOffset(0);
                        setLumaTelemetry(autoExposure.getTelemetry());
                      }}
                      className="text-cyan-400 hover:underline cursor-pointer"
                    >
                      Reset 0
                    </button>
                    <span>+2.5 (Brighter)</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {onToggleArm && (
            <button
              onClick={onToggleArm}
              className={`px-3 py-1 rounded-lg font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-sm ${
                isArmed
                  ? 'bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40'
                  : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isArmed ? 'bg-red-400 animate-ping' : 'bg-emerald-400'}`} />
              <span>{isArmed ? 'DISARM' : 'ARM'}</span>
              <kbd className="hidden sm:inline-block px-1 py-0.2 bg-slate-950 border border-slate-700 rounded text-[9px] text-slate-400">
                Space
              </kbd>
            </button>
          )}

          <span className="text-slate-500 hidden sm:inline">
            {lastAnalysisTime > 0
              ? `Evaluated: ${new Date(lastAnalysisTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
              : 'Standby'}
          </span>
        </div>
      </div>
    </div>
  );
});

CameraFeed.displayName = 'CameraFeed';
