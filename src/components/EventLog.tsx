import React, { useState } from 'react';
import { History, ShieldAlert, AlertTriangle, ShieldCheck, Trash2, Volume2, Bell, Maximize2, X, Compass, UserPlus, PackageX, FileText } from 'lucide-react';
import { SecurityEvent } from '../types';
import { ForensicReportModal } from './ForensicReportModal';

interface EventLogProps {
  events: SecurityEvent[];
  onClearEvents: () => void;
  baselineSnapshot?: string | null;
}

export const EventLog: React.FC<EventLogProps> = ({ events, onClearEvents, baselineSnapshot }) => {
  const [selectedSnapshot, setSelectedSnapshot] = useState<SecurityEvent | null>(null);
  const [reportEvent, setReportEvent] = useState<SecurityEvent | null>(null);
  const [lightboxTab, setLightboxTab] = useState<'incident' | 'previous'>('incident');
  const [filter, setFilter] = useState<'all' | 'alerts' | 'warns'>('all');

  const filteredEvents = events.filter((e) => {
    if (filter === 'alerts') return e.severity === 'alert';
    if (filter === 'warns') return e.severity === 'warn';
    return true;
  });

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
      {/* Header & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <History className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Incident &amp; Activity Log</h3>
            <p className="text-xs text-slate-400">Chronological history with forensic snapshots</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Severity filter buttons */}
          <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex items-center text-xs font-mono">
            <button
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                filter === 'all' ? 'bg-slate-800 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All ({events.length})
            </button>
            <button
              onClick={() => setFilter('alerts')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                filter === 'alerts' ? 'bg-red-500/20 text-red-300 font-bold border border-red-500/30' : 'text-slate-400 hover:text-red-400'
              }`}
            >
              Alerts ({events.filter((e) => e.severity === 'alert').length})
            </button>
            <button
              onClick={() => setFilter('warns')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                filter === 'warns' ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30' : 'text-slate-400 hover:text-amber-400'
              }`}
            >
              Warns ({events.filter((e) => e.severity === 'warn').length})
            </button>
          </div>

          {events.length > 0 && (
            <button
              onClick={onClearEvents}
              className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition cursor-pointer"
              title="Clear event log"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Events List */}
      {filteredEvents.length === 0 ? (
        <div className="py-8 text-center bg-slate-950/40 rounded-xl border border-dashed border-slate-800/80">
          <p className="text-xs text-slate-400">
            {events.length === 0
              ? 'No security incidents recorded yet. All belongings secure.'
              : 'No events match the selected filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
          {filteredEvents.map((event) => (
            <div
              key={event.id}
              className={`p-3 rounded-xl border transition-all flex items-start gap-3 ${
                event.severity === 'alert'
                  ? 'bg-red-950/20 border-red-500/40 hover:border-red-500/60'
                  : event.severity === 'warn'
                  ? 'bg-amber-950/20 border-amber-500/40 hover:border-amber-500/60'
                  : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              {/* Snapshot thumbnail */}
              {event.snapshot ? (
                <div
                  onClick={() => setSelectedSnapshot(event)}
                  className="relative w-20 h-14 rounded-lg overflow-hidden border border-slate-700 bg-slate-900 shrink-0 cursor-pointer group shadow"
                >
                  <img
                    src={event.snapshot}
                    alt="Incident snapshot"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                    <Maximize2 className="w-4 h-4 text-white" />
                  </div>
                </div>
              ) : (
                <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center shrink-0 text-slate-500">
                  {event.severity === 'alert' ? (
                    <ShieldAlert className="w-5 h-5 text-red-400" />
                  ) : event.severity === 'warn' ? (
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                  ) : (
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  )}
                </div>
              )}

              {/* Event Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded-full ${
                        event.severity === 'alert'
                          ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                          : event.severity === 'warn'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      }`}
                    >
                      {event.severity}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {new Date(event.timestamp).toLocaleTimeString()}
                    </span>
                  </div>

                  {/* Badges for reactions */}
                  <div className="flex items-center gap-1">
                    {event.spoken && (
                      <span
                        title="Spoken warning triggered"
                        className="p-1 rounded bg-slate-800 text-cyan-400"
                      >
                        <Volume2 className="w-3 h-3" />
                      </span>
                    )}
                    {event.pushSent && (
                      <span
                        title="Phone push notification dispatched"
                        className="p-1 rounded bg-red-900/60 text-red-300"
                      >
                        <Bell className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-200 font-medium leading-relaxed mb-1.5">
                  {event.description}
                </p>

                {/* Delta Tags */}
                {(event.angleMoved || event.newPerson || event.baselineDiscrepancy || event.itemDisplaced) && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {(event.baselineDiscrepancy || event.itemDisplaced) && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-red-950/80 text-red-300 border border-red-800 font-bold">
                        <PackageX className="w-3 h-3 text-red-400" />
                        Baseline Discrepancy
                      </span>
                    )}
                    {event.angleMoved && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-red-950/80 text-red-300 border border-red-800">
                        <Compass className="w-3 h-3 text-red-400" />
                        Angle Moved
                      </span>
                    )}
                    {event.newPerson && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-800">
                        <UserPlus className="w-3 h-3 text-amber-400" />
                        New Person
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Snapshot Lightbox Modal with 3-Second Delta Toggle */}
      {selectedSnapshot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl">
            <button
              onClick={() => setSelectedSnapshot(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-mono font-bold uppercase px-2.5 py-0.5 rounded-full ${
                    selectedSnapshot.severity === 'alert'
                      ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                      : selectedSnapshot.severity === 'warn'
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                      : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                  }`}
                >
                  {selectedSnapshot.severity}
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  {new Date(selectedSnapshot.timestamp).toLocaleString()}
                </span>
              </div>

              {/* Toggle if previousSnapshot exists */}
              {selectedSnapshot.previousSnapshot && (
                <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-mono">
                  <button
                    onClick={() => setLightboxTab('previous')}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      lightboxTab === 'previous'
                        ? 'bg-slate-800 text-white font-bold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Previous Frame (T-3s)
                  </button>
                  <button
                    onClick={() => setLightboxTab('incident')}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      lightboxTab === 'incident'
                        ? 'bg-cyan-600 text-white font-bold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Incident Frame (T=0)
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950 mb-4 aspect-video flex items-center justify-center shadow-inner relative">
              <img
                src={
                  lightboxTab === 'previous' && selectedSnapshot.previousSnapshot
                    ? selectedSnapshot.previousSnapshot
                    : selectedSnapshot.snapshot
                }
                alt="Enlarged incident snapshot"
                className="w-full h-full object-contain"
              />
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[10px] font-mono text-cyan-300">
                {lightboxTab === 'previous' && selectedSnapshot.previousSnapshot
                  ? 'PREVIOUS SCAN (3 SECONDS BEFORE)'
                  : 'EVALUATED SCAN FRAME'}
              </span>
            </div>

            <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase text-slate-500 block">
                  Gemini Eyewitness Observation
                </span>
                <button
                  type="button"
                  onClick={() => setReportEvent(selectedSnapshot)}
                  className="px-2.5 py-1 bg-red-950 hover:bg-red-900 text-red-300 border border-red-800 rounded-lg text-xs font-mono font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Generate Police Dossier</span>
                </button>
              </div>
              <p className="text-sm font-semibold text-slate-200">
                &ldquo;{selectedSnapshot.description}&rdquo;
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Forensic Report Modal */}
      <ForensicReportModal
        isOpen={Boolean(reportEvent)}
        onClose={() => setReportEvent(null)}
        event={reportEvent}
        baselineSnapshot={baselineSnapshot}
      />
    </div>
  );
};
