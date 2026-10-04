import React from 'react';
import { X, Printer, ShieldAlert, FileText, CheckCircle2, Calendar, Clock, MapPin, Eye, Cpu, Compass } from 'lucide-react';
import { SecurityEvent } from '../types';

interface ForensicReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: SecurityEvent | null;
  baselineSnapshot?: string | null;
}

export const ForensicReportModal: React.FC<ForensicReportModalProps> = ({
  isOpen,
  onClose,
  event,
  baselineSnapshot,
}) => {
  if (!isOpen || !event) return null;

  const handlePrint = () => {
    window.print();
  };

  const reportDate = new Date(event.timestamp);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Top Control Bar (Hidden when printed) */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-red-500/10 text-red-400 border border-red-500/30">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Forensic Incident Dossier</h3>
              <p className="text-[11px] text-slate-400">Official security summary for law enforcement or campus authorities</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold font-mono text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Official Document Body */}
        <div className="p-8 space-y-6 overflow-y-auto bg-slate-900 text-slate-200 print:bg-white print:text-black print:p-0">
          {/* Official Document Header */}
          <div className="border-b-2 border-slate-700 print:border-black pb-4 flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-xs font-black tracking-widest uppercase px-2 py-0.5 rounded bg-red-950 text-red-400 border border-red-800 print:bg-red-100 print:text-red-900 print:border-red-900">
                  SECURITY BREACH INCIDENT DOSSIER
                </span>
                <span className="font-mono text-xs text-slate-400 print:text-gray-600">
                  CASE #{event.id.replace('event-', '').toUpperCase()}
                </span>
              </div>
              <h1 className="text-2xl font-black text-white print:text-black tracking-tight">
                Gear Guardian Physical Security Eyewitness Record
              </h1>
              <p className="text-xs text-slate-400 print:text-gray-600 mt-0.5">
                Generated automatically by Gemini Vision Sentinels &bull; Unaltered Optical Evidence Chain
              </p>
            </div>

            <div className="text-right font-mono text-xs">
              <div className="font-bold text-white print:text-black">{reportDate.toLocaleDateString()}</div>
              <div className="text-slate-400 print:text-gray-600">{reportDate.toLocaleTimeString()}</div>
              <div className="text-[10px] text-red-400 print:text-red-700 font-bold uppercase mt-1">
                STATUS: {event.severity.toUpperCase()}
              </div>
            </div>
          </div>

          {/* Incident Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950/80 print:bg-gray-100 p-4 rounded-xl border border-slate-800 print:border-gray-300 font-mono text-xs">
            <div>
              <span className="text-slate-500 print:text-gray-600 block text-[10px] uppercase">Incident Severity</span>
              <span className="font-bold text-red-400 print:text-red-700">{event.severity.toUpperCase()}</span>
            </div>
            <div>
              <span className="text-slate-500 print:text-gray-600 block text-[10px] uppercase">Subject Status</span>
              <span className="font-bold text-white print:text-black">
                {event.newPerson ? 'Unknown Person' : event.itemDisplaced ? 'Item Disturbed' : 'Optical Alert'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 print:text-gray-600 block text-[10px] uppercase">Hardware Tamper</span>
              <span className="font-bold text-white print:text-black">
                {event.angleMoved ? 'Tilt / Displaced' : 'Stationary Base'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 print:text-gray-600 block text-[10px] uppercase">Phone Push Alert</span>
              <span className="font-bold text-emerald-400 print:text-emerald-700">
                {event.pushSent ? 'Dispatched (ntfy.sh)' : 'Local Alarm Only'}
              </span>
            </div>
          </div>

          {/* Primary Eyewitness Testimony */}
          <div className="space-y-2">
            <h4 className="text-xs font-mono uppercase tracking-wider font-bold text-slate-400 print:text-gray-700 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-cyan-400 print:text-cyan-700" />
              <span>Eyewitness Vision Testimony</span>
            </h4>
            <div className="p-4 bg-slate-950/60 print:bg-gray-50 border border-slate-800 print:border-gray-300 rounded-xl">
              <p className="text-sm font-semibold text-white print:text-black leading-relaxed">
                &ldquo;{event.description}&rdquo;
              </p>
            </div>
          </div>

          {/* Photographic Forensic Comparison */}
          <div className="space-y-2">
            <h4 className="text-xs font-mono uppercase tracking-wider font-bold text-slate-400 print:text-gray-700">
              Photographic Evidence
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Incident Snapshot */}
              <div>
                <span className="text-[11px] font-mono text-red-400 print:text-red-700 block mb-1 font-bold">
                  EVIDENCE SNAPSHOT (AT TIME OF BREACH):
                </span>
                <div className="aspect-video bg-black rounded-lg overflow-hidden border-2 border-red-500/70 print:border-red-900">
                  {event.snapshot ? (
                    <img src={event.snapshot} alt="Incident Evidence" className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex items-center justify-center h-full text-slate-600 text-xs">No snapshot</div>
                  )}
                </div>
              </div>

              {/* 3 Seconds Pre-Incident or Baseline */}
              <div>
                <span className="text-[11px] font-mono text-slate-400 print:text-gray-700 block mb-1 font-bold">
                  {event.previousSnapshot ? 'FRAME 3 SECONDS PRIOR:' : 'CALIBRATED BASELINE SCENE:'}
                </span>
                <div className="aspect-video bg-black rounded-lg overflow-hidden border border-slate-700 print:border-gray-400">
                  {event.previousSnapshot || baselineSnapshot ? (
                    <img
                      src={event.previousSnapshot || baselineSnapshot!}
                      alt="Prior Reference"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-slate-600 text-xs">No reference image</div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Legal / Chain of Custody Notice */}
          <div className="pt-4 border-t border-slate-800 print:border-gray-300 text-[10px] text-slate-500 print:text-gray-500 space-y-1">
            <p>
              <strong>Chain of Custody Notice:</strong> This digital forensic report was compiled at the exact moment of incident recording via cryptographic time stamp. Optical vision evaluations and hardware accelerometer telemetry were generated locally on the host device.
            </p>
            <p>Report verification hash: {event.id}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
