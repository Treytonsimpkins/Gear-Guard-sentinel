import React, { useState, useEffect } from 'react';
import { X, Camera, CheckCircle2, UserCheck, RefreshCw, ShieldCheck } from 'lucide-react';

interface OwnerEnrollModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCaptureFrame: () => string | null;
  onSaveOwner: (dataUrl: string) => void;
  existingOwnerImage: string | null;
}

export const OwnerEnrollModal: React.FC<OwnerEnrollModalProps> = ({
  isOpen,
  onClose,
  onCaptureFrame,
  onSaveOwner,
  existingOwnerImage,
}) => {
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCapturedPreview(existingOwnerImage);
      setCountdown(null);
    }
  }, [isOpen, existingOwnerImage]);

  if (!isOpen) return null;

  const startCountdownCapture = () => {
    setCountdown(3);
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          // Take snapshot
          const frame = onCaptureFrame();
          if (frame) {
            setCapturedPreview(frame);
          }
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleImmediateCapture = () => {
    const frame = onCaptureFrame();
    if (frame) {
      setCapturedPreview(frame);
    }
  };

  const handleSave = () => {
    if (capturedPreview) {
      onSaveOwner(capturedPreview);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-1.5">
              <span>Enroll Owner Face (Whitelist)</span>
            </h3>
            <p className="text-xs text-slate-400">
              Prevents false alarms by recognizing you at your own desk
            </p>
          </div>
        </div>

        {/* Instructions banner */}
        <div className="p-3 bg-slate-950/70 border border-slate-800/80 rounded-xl mb-4 text-xs text-slate-300 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            Look directly at the webcam so your face is clearly visible. The AI uses this profile to identify you as the legitimate owner and avoid triggering alarms while you work.
          </span>
        </div>

        {/* Capture / Preview Window */}
        <div className="relative aspect-video w-full bg-slate-950 rounded-xl overflow-hidden border border-slate-800 mb-4 flex items-center justify-center">
          {capturedPreview ? (
            <img
              src={capturedPreview}
              alt="Enrolled owner preview"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="text-center p-6 text-slate-500">
              <Camera className="w-10 h-10 mx-auto mb-2 text-slate-600" />
              <p className="text-xs">Click capture when ready to take your owner reference photo</p>
            </div>
          )}

          {/* Countdown Overlay */}
          {countdown !== null && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <span className="text-6xl font-black text-white font-mono animate-ping">
                {countdown}
              </span>
            </div>
          )}

          {/* Oval face guide overlay if not yet captured */}
          {!capturedPreview && countdown === null && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-30">
              <div className="w-36 h-48 rounded-[50%] border-2 border-dashed border-emerald-400 flex items-center justify-center">
                <span className="text-[10px] font-mono text-emerald-400 uppercase">Position Face</span>
              </div>
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={startCountdownCapture}
              disabled={countdown !== null}
              className="flex-1 sm:flex-initial px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Camera className="w-3.5 h-3.5 text-cyan-400" />
              <span>3s Timer Shot</span>
            </button>

            <button
              onClick={handleImmediateCapture}
              className="flex-1 sm:flex-initial px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Snap Now</span>
            </button>
          </div>

          <button
            onClick={handleSave}
            disabled={!capturedPreview}
            className="w-full sm:w-auto px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold font-mono tracking-wide rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Confirm &amp; Save Owner</span>
          </button>
        </div>
      </div>
    </div>
  );
};
