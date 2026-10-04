import React, { useState } from 'react';
import { Bell, ExternalLink, QrCode, Send, Copy, Check, Info } from 'lucide-react';
import { ntfyService } from '../services/ntfy';

interface NtfySettingsProps {
  topic: string;
  onTopicChange: (newTopic: string) => void;
  onOpenQR: () => void;
  onTestPush: () => void;
  isTestingPush: boolean;
  pushStatusMessage: string | null;
}

export const NtfySettings: React.FC<NtfySettingsProps> = ({
  topic,
  onTopicChange,
  onOpenQR,
  onTestPush,
  isTestingPush,
  pushStatusMessage,
}) => {
  const [copied, setCopied] = useState(false);
  const topicUrl = ntfyService.getTopicUrl(topic);

  const handleCopy = () => {
    navigator.clipboard.writeText(topicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Phone Push Notifications (ntfy.sh)</h3>
            <p className="text-xs text-slate-400">Zero backend needed &bull; Instant push to iOS/Android</p>
          </div>
        </div>

        <button
          onClick={onOpenQR}
          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-400 hover:text-cyan-300 border border-cyan-500/30 rounded-xl text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
          title="Scan QR Code with phone"
        >
          <QrCode className="w-3.5 h-3.5" />
          <span>Scan QR</span>
        </button>
      </div>

      {/* Topic input */}
      <div>
        <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold mb-1.5">
          Push Topic Channel
        </label>
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 font-mono select-none">
              ntfy.sh/
            </span>
            <input
              type="text"
              value={topic}
              onChange={(e) => onTopicChange(e.target.value)}
              placeholder="my-secret-topic"
              className="w-full pl-20 pr-3 py-2 bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl text-xs font-mono text-white outline-none transition"
            />
          </div>

          <button
            onClick={handleCopy}
            className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-300 hover:text-white transition cursor-pointer shrink-0"
            title="Copy subscription URL"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>

          <a
            href={topicUrl}
            target="_blank"
            rel="noreferrer"
            className="p-2 bg-cyan-600 hover:bg-cyan-500 rounded-xl text-white transition cursor-pointer shrink-0"
            title="Open topic in new tab"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Live Phone Link Display */}
      <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
        <div className="truncate mr-2">
          <span className="text-slate-500 font-mono">Phone URL: </span>
          <a
            href={topicUrl}
            target="_blank"
            rel="noreferrer"
            className="text-cyan-400 hover:underline font-mono"
          >
            {topicUrl}
          </a>
        </div>
        <span className="shrink-0 text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/60">
          Ready
        </span>
      </div>

      {/* Test push trigger & status */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
        <button
          onClick={onTestPush}
          disabled={isTestingPush}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5 text-cyan-400" />
          {isTestingPush ? 'Sending Test Push...' : 'Send Test Alert to Phone'}
        </button>

        {pushStatusMessage && (
          <span className="text-xs font-mono text-slate-300 truncate">
            {pushStatusMessage}
          </span>
        )}
      </div>

      <div className="flex items-start gap-2 text-[11px] text-slate-500">
        <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
        <span>
          Open the link on your phone browser or the free ntfy app (no account needed). When an alert fires, your phone will chime immediately.
        </span>
      </div>
    </div>
  );
};
