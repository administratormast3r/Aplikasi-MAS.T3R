import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer, X } from 'lucide-react';
import { saveDataUrlFile } from '../lib/fileDownload';

interface QRLabelModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  code: string;
  subtitle: string;
  schoolName: string;
  typeLabel: 'Aset' | 'Ruangan';
}

export const QRLabelModal: React.FC<QRLabelModalProps> = ({
  isOpen,
  onClose,
  title,
  code,
  subtitle,
  schoolName,
  typeLabel,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    const payload = JSON.stringify({
      jenis: typeLabel,
      kode: code,
      nama: title,
      sekolah: schoolName,
    });
    QRCode.toDataURL(payload, {
      width: 320,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [isOpen, code, title, schoolName, typeLabel]);

  if (!isOpen) return null;

  const handleDownloadLabel = () => {
    if (!qrDataUrl) return;
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

    ctx.fillStyle = '#00529B';
    ctx.fillRect(12, 12, canvas.width - 24, 58);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(schoolName.slice(0, 38), 32, 49);

    const qrImg = new Image();
    qrImg.onload = () => {
      ctx.drawImage(qrImg, 32, 92, 232, 232);

      ctx.fillStyle = '#475569';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(`LABEL ${typeLabel.toUpperCase()} INVENTARIS`, 290, 122);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 28px monospace';
      ctx.fillText(code, 290, 166);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 22px sans-serif';
      const words = title.split(' ');
      let line1 = '';
      let line2 = '';
      for (const word of words) {
        if ((line1 + ' ' + word).trim().length <= 24) {
          line1 = (line1 + ' ' + word).trim();
        } else {
          line2 = (line2 + ' ' + word).trim();
        }
      }
      ctx.fillText(line1, 290, 214);
      if (line2) {
        ctx.fillText(line2.slice(0, 26), 290, 244);
      }

      ctx.fillStyle = '#64748b';
      ctx.font = '16px sans-serif';
      ctx.fillText(subtitle.slice(0, 34), 290, 292);

      const pngDataUrl = canvas.toDataURL('image/png');
      saveDataUrlFile(pngDataUrl, `label-qr-${code.toLowerCase()}.png`, 'image/png');
    };
    qrImg.src = qrDataUrl;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-lg font-bold text-slate-900">Label QR {typeLabel}</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
            aria-label="Tutup modal QR"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="bg-[#00529B] px-4 py-2.5 text-sm font-semibold text-white truncate">
            {schoolName}
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4 p-4">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Kode QR ${code}`}
                className="h-36 w-36 rounded-lg border border-slate-100 shrink-0"
              />
            ) : (
              <div className="flex h-36 w-36 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-500">
                Membuat QR...
              </div>
            )}
            <div className="min-w-0 text-center sm:text-left">
              <p className="text-xs font-medium text-slate-500">
                Label {typeLabel}
              </p>
              <p className="mt-1 font-mono-tabular text-base font-bold text-slate-900">
                {code}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800 line-clamp-2">
                {title}
              </p>
              <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                {subtitle}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Printer className="h-4 w-4" />
            <span>Cetak</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadLabel}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#00529B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#003B73] transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>Unduh PNG</span>
          </button>
        </div>
      </div>
    </div>
  );
};
