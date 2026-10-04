import React, { useRef, useEffect, useState } from 'react';
import { X, Download, Image as ImageIcon, Sparkles, Check } from 'lucide-react';

interface ThumbnailModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ThumbnailModal: React.FC<ThumbnailModalProps> = ({ isOpen, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const renderCanvas = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = 1200;
      const height = 675;
      canvas.width = width;
      canvas.height = height;

      // 1. Deep Cyber Grid Background
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, '#030712'); // slate-950
      bgGrad.addColorStop(0.5, '#0b132b');
      bgGrad.addColorStop(1, '#020617');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle Background Grid
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.08)';
      ctx.lineWidth = 1;
      const gridSize = 40;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Neon Glow Orbs in Background
      const cyanGlow = ctx.createRadialGradient(240, 200, 10, 240, 200, 350);
      cyanGlow.addColorStop(0, 'rgba(6, 182, 212, 0.25)');
      cyanGlow.addColorStop(1, 'rgba(6, 182, 212, 0)');
      ctx.fillStyle = cyanGlow;
      ctx.fillRect(0, 0, width, height);

      const purpleGlow = ctx.createRadialGradient(960, 480, 10, 960, 480, 400);
      purpleGlow.addColorStop(0, 'rgba(147, 51, 234, 0.22)');
      purpleGlow.addColorStop(1, 'rgba(147, 51, 234, 0)');
      ctx.fillStyle = purpleGlow;
      ctx.fillRect(0, 0, width, height);

      const amberGlow = ctx.createRadialGradient(600, 340, 5, 600, 340, 250);
      amberGlow.addColorStop(0, 'rgba(245, 158, 11, 0.12)');
      amberGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = amberGlow;
      ctx.fillRect(0, 0, width, height);

      // 2. Corner Framing Accents (HUD brackets)
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 3;
      const m = 35;
      const bLen = 50;

      // Top Left
      ctx.beginPath();
      ctx.moveTo(m + bLen, m);
      ctx.lineTo(m, m);
      ctx.lineTo(m, m + bLen);
      ctx.stroke();

      // Top Right
      ctx.beginPath();
      ctx.moveTo(width - m - bLen, m);
      ctx.lineTo(width - m, m);
      ctx.lineTo(width - m, m + bLen);
      ctx.stroke();

      // Bottom Left
      ctx.beginPath();
      ctx.moveTo(m, height - m - bLen);
      ctx.lineTo(m, height - m);
      ctx.lineTo(m + bLen, height - m);
      ctx.stroke();

      // Bottom Right
      ctx.beginPath();
      ctx.moveTo(width - m - bLen, height - m);
      ctx.lineTo(width - m, height - m);
      ctx.lineTo(width - m, height - m - bLen);
      ctx.stroke();

      // 3. RowdyHacks Top Badge
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.6)';
      ctx.lineWidth = 1.5;
      const badgeW = 280;
      const badgeH = 38;
      const badgeX = (width - badgeW) / 2;
      const badgeY = 55;
      ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 19);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 15px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('⚡ ROWDYHACKS 2026 SHOWCASE', width / 2, badgeY + 24);

      // 4. Central Holographic Sentry Shield & Eye Icon
      const centerX = width / 2;
      const iconY = 175;

      // Outer glowing ring
      ctx.save();
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.7)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(centerX, iconY, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Inner shield background
      const shieldGrad = ctx.createLinearGradient(centerX - 40, iconY - 40, centerX + 40, iconY + 40);
      shieldGrad.addColorStop(0, '#06b6d4');
      shieldGrad.addColorStop(1, '#3b82f6');
      ctx.fillStyle = shieldGrad;

      // Shield path
      ctx.beginPath();
      ctx.moveTo(centerX, iconY - 38);
      ctx.lineTo(centerX + 32, iconY - 20);
      ctx.lineTo(centerX + 26, iconY + 18);
      ctx.lineTo(centerX, iconY + 36);
      ctx.lineTo(centerX - 26, iconY + 18);
      ctx.lineTo(centerX - 32, iconY - 20);
      ctx.closePath();
      ctx.fill();

      // Inner lock / eye in shield
      ctx.fillStyle = '#030712';
      ctx.beginPath();
      ctx.arc(centerX, iconY - 4, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(centerX, iconY - 4, 6, 0, Math.PI * 2);
      ctx.fill();

      // Sentry Radar Sweep Rays
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(centerX - 56, iconY);
      ctx.lineTo(centerX - 130, iconY - 40);
      ctx.moveTo(centerX + 56, iconY);
      ctx.lineTo(centerX + 130, iconY - 40);
      ctx.stroke();

      // 5. Huge Futuristic Title: GEAR GUARDIAN
      ctx.textAlign = 'center';
      ctx.font = '900 74px system-ui, -apple-system, sans-serif';
      
      // Shadow glow
      ctx.shadowColor = 'rgba(6, 182, 212, 0.8)';
      ctx.shadowBlur = 30;
      ctx.fillStyle = '#ffffff';
      ctx.fillText('GEAR GUARDIAN', centerX, 305);

      ctx.shadowBlur = 0; // reset shadow

      // Gradient accent on title
      const textGrad = ctx.createLinearGradient(centerX - 250, 0, centerX + 250, 0);
      textGrad.addColorStop(0, '#38bdf8');
      textGrad.addColorStop(0.5, '#ffffff');
      textGrad.addColorStop(1, '#818cf8');
      ctx.fillStyle = textGrad;
      ctx.fillText('GEAR GUARDIAN', centerX, 305);

      // 6. Subtitle / Value Proposition
      ctx.font = '600 24px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('AI Workstation Sentry & Anti-Theft Sentinel', centerX, 350);

      ctx.font = '500 18px monospace';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('Autonomous Theft Protection for College Libraries & Hackathon Halls', centerX, 388);

      // 7. Feature Highlights Cards (3 Pill Cards)
      const cards = [
        {
          tag: 'SPATIAL VISION',
          title: 'Gemini Multimodal AI',
          desc: 'Baseline desk memory & displacement detection',
          borderColor: 'rgba(6, 182, 212, 0.5)',
          tagColor: '#38bdf8',
        },
        {
          tag: 'ACTIVE DETERRENCE',
          title: 'Voice Warnings & Siren',
          desc: 'Confronts thieves & blares high-decibel alarm',
          borderColor: 'rgba(239, 68, 68, 0.5)',
          tagColor: '#f87171',
        },
        {
          tag: 'ZERO-SETUP ALERTS',
          title: 'Instant Phone Push',
          desc: 'Photo evidence to your phone via ntfy.sh',
          borderColor: 'rgba(16, 185, 129, 0.5)',
          tagColor: '#34d399',
        },
      ];

      const cWidth = 330;
      const cHeight = 110;
      const cSpacing = 24;
      const startX = (width - (cards.length * cWidth + (cards.length - 1) * cSpacing)) / 2;
      const cY = 440;

      cards.forEach((c, idx) => {
        const x = startX + idx * (cWidth + cSpacing);

        // Card background
        ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
        ctx.strokeStyle = c.borderColor;
        ctx.lineWidth = 1.5;
        ctx.roundRect(x, cY, cWidth, cHeight, 16);
        ctx.fill();
        ctx.stroke();

        // Card Tag
        ctx.textAlign = 'left';
        ctx.font = 'bold 11px monospace';
        ctx.fillStyle = c.tagColor;
        ctx.fillText(c.tag, x + 20, cY + 28);

        // Card Title
        ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(c.title, x + 20, cY + 56);

        // Card Description
        ctx.font = '400 13px system-ui, -apple-system, sans-serif';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(c.desc, x + 20, cY + 84);
      });

      // 8. Footer Metadata Ribbon
      ctx.textAlign = 'center';
      ctx.font = '500 13px monospace';
      ctx.fillStyle = '#64748b';
      ctx.fillText(
        'WEB-FIRST ARCHITECTURE • NO DONGLES • REAL-TIME ACCELEROMETER DEFENSE • POLICE DOSSIER GENERATOR',
        centerX,
        height - 35
      );
    };

    // Small delay to ensure fonts and DOM are ready
    setTimeout(renderCanvas, 50);
  }, [isOpen]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'Gear-Guardian-RowdyHacks-Thumbnail.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl flex flex-col max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                Project Showcase Thumbnail (16:9)
                <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-mono">
                  1200 × 675 HD
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Ready for Devpost project gallery, YouTube video thumbnail, or slide deck cover.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Thumbnail Preview Area */}
        <div className="my-5 rounded-2xl overflow-hidden border-2 border-slate-700 bg-slate-950 shadow-2xl flex items-center justify-center">
          <canvas
            ref={canvasRef}
            className="w-full h-auto aspect-video max-h-[58vh] object-contain block"
          />
        </div>

        {/* Action Controls & Instructions */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-800">
          <div className="text-xs text-slate-400 flex items-center gap-2 font-mono">
            <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>High-DPI 16:9 banner rendered natively with cyber optics & RowdyHacks insignia.</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition cursor-pointer"
            >
              Close
            </button>
            <button
              onClick={handleDownload}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition shadow-lg cursor-pointer ${
                downloaded
                  ? 'bg-emerald-600 text-white shadow-emerald-500/20'
                  : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-cyan-500/20'
              }`}
            >
              {downloaded ? (
                <>
                  <Check className="w-4 h-4" />
                  Downloaded PNG!
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Download 16:9 Thumbnail PNG
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
