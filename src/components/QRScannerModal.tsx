import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  AlertCircle,
  Camera,
  ImageUp,
  Package,
  QrCode,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { InventoryItem, LocationRoom } from '../types/inventory';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: InventoryItem[];
  locations: LocationRoom[];
  onFoundItem?: (item: InventoryItem) => void;
  onFoundRoom?: (room: LocationRoom) => void;
  onFallbackSearch?: (query: string) => void;
}

interface ParsedQRPayload {
  raw: string;
  code: string;
  foundationCode?: string;
  jenis?: string;
}

function parseQRPayload(rawText: string): ParsedQRPayload {
  const trimmed = rawText.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const obj = JSON.parse(trimmed) as {
        kode?: unknown;
        code?: unknown;
        kodeYayasan?: unknown;
        foundationCode?: unknown;
        jenis?: unknown;
        type?: unknown;
      };
      const code = String(obj.kode ?? obj.code ?? '').trim();
      const foundationCode = String(obj.kodeYayasan ?? obj.foundationCode ?? '').trim();
      let jenis = obj.jenis ? String(obj.jenis).trim() : undefined;
      if (!jenis && obj.type) {
        const t = String(obj.type).trim().toLowerCase();
        if (t === 'asset' || t === 'aset') jenis = 'Aset';
        else if (t === 'room' || t === 'ruangan') jenis = 'Ruangan';
      }
      if (code || foundationCode) {
        return { raw: trimmed, code: code || foundationCode, foundationCode, jenis };
      }
    } catch {
      // Fallback to raw text
    }
  }
  return { raw: trimmed, code: trimmed };
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  isOpen,
  onClose,
  items,
  locations,
  onFoundItem,
  onFoundRoom,
  onFallbackSearch,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScanTimeRef = useRef<number>(0);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraState, setCameraState] = useState<
    'starting' | 'active' | 'denied' | 'unavailable'
  >('starting');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [notFoundInfo, setNotFoundInfo] = useState<ParsedQRPayload | null>(null);
  const [manualCode, setManualCode] = useState('');

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleDecodedValue = useCallback(
    (rawText: string): boolean => {
      const parsed = parseQRPayload(rawText);
      const needle = parsed.code.toLowerCase();
      if (!needle) return false;

      const preferRoom = parsed.jenis?.toLowerCase() === 'ruangan';
      const preferItem =
        parsed.jenis?.toLowerCase() === 'aset' || parsed.jenis?.toLowerCase() === 'barang';

      const matchedItem =
        items.find((i) => i.code.toLowerCase() === needle) ??
        items.find(
          (i) => (i.foundationCode ?? '').trim().toLowerCase() === needle
        ) ??
        (parsed.foundationCode
          ? items.find(
              (i) =>
                (i.foundationCode ?? '').trim().toLowerCase() ===
                parsed.foundationCode!.toLowerCase()
            )
          : undefined) ??
        items.find((i) => i.id.toLowerCase() === needle);

      const matchedRoom =
        locations.find((r) => r.code.toLowerCase() === needle) ??
        locations.find((r) => r.id.toLowerCase() === needle);

      if (preferRoom && matchedRoom && onFoundRoom) {
        stopCamera();
        onFoundRoom(matchedRoom);
        onClose();
        return false;
      }

      if (preferItem && matchedItem && onFoundItem) {
        stopCamera();
        onFoundItem(matchedItem);
        onClose();
        return false;
      }

      if (matchedItem && onFoundItem) {
        stopCamera();
        onFoundItem(matchedItem);
        onClose();
        return false;
      }

      if (matchedRoom && onFoundRoom) {
        stopCamera();
        onFoundRoom(matchedRoom);
        onClose();
        return false;
      }

      setNotFoundInfo(parsed);
      return false;
    },
    [items, locations, onClose, onFoundItem, onFoundRoom, stopCamera]
  );

  const startScanLoop = useCallback(() => {
    const tick = (now: number) => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (
        video.readyState === video.HAVE_ENOUGH_DATA &&
        video.videoWidth > 0 &&
        video.videoHeight > 0 &&
        now - lastScanTimeRef.current >= 140
      ) {
        lastScanTimeRef.current = now;
        const maxDim = 640;
        const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
        const w = Math.max(1, Math.floor(video.videoWidth * scale));
        const h = Math.max(1, Math.floor(video.videoHeight * scale));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, w, h);
          const imageData = ctx.getImageData(0, 0, w, h);
          const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'attemptBoth',
          });
          if (decoded?.data) {
            const shouldContinue = handleDecodedValue(decoded.data);
            if (!shouldContinue) return;
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [handleDecodedValue]);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setNotFoundInfo(null);
      setCameraError(null);
      setManualCode('');
      return;
    }

    let cancelled = false;

    const initCamera = async () => {
      stopCamera();
      setCameraState('starting');
      setCameraError(null);

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        setCameraState('unavailable');
        setCameraError(
          'Browser atau perangkat ini tidak mendukung akses kamera langsung. Anda tetap dapat memindai dari gambar atau memasukkan kode secara manual.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          for (const t of stream.getTracks()) t.stop();
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setCameraState('active');
        startScanLoop();
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraState('denied');
          setCameraError(
            'Izin kamera ditolak. Berikan izin akses kamera di pengaturan browser/HP, atau gunakan tombol "Pilih Gambar QR" di bawah.'
          );
        } else {
          setCameraState('unavailable');
          setCameraError(
            'Kamera tidak ditemukan atau sedang dipakai aplikasi lain. Gunakan tombol "Pilih Gambar QR" atau ketik kode di bawah.'
          );
        }
      }
    };

    void initCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [isOpen, facingMode, startScanLoop, stopCamera]);

  const handleImageScan = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onerror = () => {
      setCameraError('Gagal membaca file gambar dari galeri. Coba pilih file lain.');
    };
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => {
        setCameraError('Format gambar tidak didukung atau rusak. Gunakan file JPG/PNG yang valid.');
      };
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1024;
        const scale = Math.min(1, maxDim / Math.max(1, img.width, img.height));
        canvas.width = Math.max(1, Math.floor(img.width * scale));
        canvas.height = Math.max(1, Math.floor(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setCameraError('Browser tidak mendukung pemrosesan gambar QR.');
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (decoded?.data) {
          handleDecodedValue(decoded.data);
        } else {
          setCameraError('QR Code tidak terbaca pada gambar tersebut. Pastikan QR terlihat jelas.');
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    handleDecodedValue(manualCode.trim());
  };

  useEffect(() => {
    if (!notFoundInfo) return;
    const t = window.setTimeout(() => setNotFoundInfo(null), 5000);
    return () => window.clearTimeout(t);
  }, [notFoundInfo]);

  useEffect(() => {
    if (!cameraError || cameraState !== 'active') return;
    const t = window.setTimeout(() => setCameraError(null), 5000);
    return () => window.clearTimeout(t);
  }, [cameraError, cameraState]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/70 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#00529B]">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Pemindai QR Aset &amp; Ruangan
              </h2>
              <p className="text-xs text-slate-500">
                Arahkan kamera ke stiker QR label inventaris.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
            aria-label="Tutup pemindai QR"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Camera Viewport */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 aspect-[4/3] flex items-center justify-center">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`h-full w-full object-cover ${
              cameraState === 'active' ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <canvas ref={canvasRef} className="hidden" />

          {cameraState === 'active' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="relative h-48 w-48 rounded-2xl border-2 border-sky-400/90 shadow-[0_0_0_9999px_rgba(15,23,42,0.45)]">
                <div className="absolute left-2 right-2 top-1/2 h-0.5 -translate-y-1/2 bg-sky-400 animate-pulse" />
              </div>
            </div>
          )}

          {cameraState === 'starting' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white px-6 text-center">
              <Camera className="h-8 w-8 text-sky-400 animate-pulse" />
              <p className="text-xs font-medium text-slate-200">
                Mengaktifkan kamera perangkat...
              </p>
            </div>
          )}

          {(cameraState === 'denied' || cameraState === 'unavailable') && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900 px-6 text-center text-white">
              <AlertCircle className="h-8 w-8 text-amber-400" />
              <p className="text-xs font-semibold text-amber-200">
                Kamera Tidak Aktif
              </p>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                {cameraError}
              </p>
            </div>
          )}

          {cameraState === 'active' && (
            <button
              type="button"
              onClick={() =>
                setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
              }
              className="absolute right-3 bottom-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-slate-900/80 px-3 text-xs font-semibold text-white backdrop-blur-xs hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Ganti Kamera</span>
            </button>
          )}
        </div>

        {cameraError && cameraState === 'active' && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
            {cameraError}
          </div>
        )}

        {/* Scanned QR Not Found Card */}
        {notFoundInfo && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <Package className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-amber-900">
                  Kode QR Terbaca, Data Belum Ditemukan
                </p>
                <p className="mt-0.5 font-mono-tabular text-xs font-semibold text-slate-800 break-all">
                  {notFoundInfo.code}
                </p>
                {notFoundInfo.foundationCode && (
                  <p className="mt-0.5 font-mono-tabular text-[11px] font-semibold text-indigo-700 break-all">
                    Kd. Yayasan: {notFoundInfo.foundationCode}
                  </p>
                )}
                <p className="mt-1 text-[11px] text-amber-800">
                  Pastikan aset atau ruangan dengan kode tersebut sudah tercatat di perangkat ini.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {onFallbackSearch && (
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    onFallbackSearch(notFoundInfo.code);
                    onClose();
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#00529B] px-3 text-xs font-semibold text-white hover:bg-[#003B73]"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>Cari di Daftar Aset</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setNotFoundInfo(null);
                  startScanLoop();
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span>Pindai Ulang</span>
              </button>
            </div>
          </div>
        )}

        {/* Alternative: Image File & Manual Code */}
        <div className="space-y-3 border-t border-slate-100 pt-3">
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
              <ImageUp className="h-4 w-4 text-[#00529B]" />
              <span>Pilih Gambar QR dari Galeri</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageScan}
                className="hidden"
              />
            </label>
          </div>

          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Atau ketik kode aset, kode yayasan, atau ruangan"
              className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-[#00529B] px-4 text-xs font-semibold text-white hover:bg-[#003B73] whitespace-nowrap"
            >
              Cari Kode
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
