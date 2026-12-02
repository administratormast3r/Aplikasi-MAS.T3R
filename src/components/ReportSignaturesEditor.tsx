import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { FileSignature, QrCode, Trash2, Upload } from 'lucide-react';
import { ReportSignatorySettings, SignatureMode } from '../types/inventory';
import { compressImageFile } from '../lib/utils';

interface ReportSignaturesEditorProps {
  value: ReportSignatorySettings;
  schoolName: string;
  onChange: (next: ReportSignatorySettings) => void;
  onError?: (msg: string) => void;
}

interface RoleBlockProps {
  title: string;
  roleDesc: string;
  nameLabel: string;
  nameValue: string;
  nipValue: string;
  mode: SignatureMode;
  imageDataUrl: string | null;
  qrImageDataUrl: string | null;
  qrPreviewUrl: string;
  namePlaceholder: string;
  onNameChange: (val: string) => void;
  onNipChange: (val: string) => void;
  onModeChange: (mode: SignatureMode) => void;
  onUploadImage: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClearImage: () => void;
  onUploadQrImage: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClearQrImage: () => void;
}

const RoleSignatureBlock: React.FC<RoleBlockProps> = ({
  title,
  roleDesc,
  nameLabel,
  nameValue,
  nipValue,
  mode,
  imageDataUrl,
  qrImageDataUrl,
  qrPreviewUrl,
  namePlaceholder,
  onNameChange,
  onNipChange,
  onModeChange,
  onUploadImage,
  onClearImage,
  onUploadQrImage,
  onClearQrImage,
}) => {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
      <div>
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500">{roleDesc}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {nameLabel}
          </label>
          <input
            type="text"
            value={nameValue}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder={namePlaceholder}
            className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            NIP / NIK (Opsional)
          </label>
          <input
            type="text"
            value={nipValue}
            onChange={(e) => onNipChange(e.target.value)}
            placeholder="Kosongkan jika tidak perlu"
            className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-2 pt-1">
        <p className="text-xs font-semibold text-slate-700">
          Jenis Tanda Tangan di Laporan PDF
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onModeChange('blank')}
            className={`min-h-[40px] rounded-xl px-3 text-xs font-semibold border transition-colors ${
              mode === 'blank'
                ? 'border-[#00529B] bg-[#00529B] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            Kolom Kosong (TTD Basah)
          </button>
          <button
            type="button"
            onClick={() => onModeChange('image')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold border transition-colors ${
              mode === 'image'
                ? 'border-[#00529B] bg-[#00529B] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <FileSignature className="h-3.5 w-3.5" />
            <span>Upload Gambar TTD</span>
          </button>
          <button
            type="button"
            onClick={() => onModeChange('qr')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold border transition-colors ${
              mode === 'qr'
                ? 'border-[#00529B] bg-[#00529B] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <QrCode className="h-3.5 w-3.5" />
            <span>Barcode QR TTD</span>
          </button>
        </div>

        {mode === 'image' && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
            {imageDataUrl ? (
              <img
                src={imageDataUrl}
                alt={`Tanda tangan ${title}`}
                className="h-14 max-w-[160px] object-contain rounded border border-slate-100 bg-white p-1"
              />
            ) : (
              <div className="flex h-14 w-36 items-center justify-center rounded border border-dashed border-slate-300 bg-slate-50 text-[11px] text-slate-400">
                Belum ada gambar TTD
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                <Upload className="h-3.5 w-3.5 text-[#00529B]" />
                <span>{imageDataUrl ? 'Ganti Gambar TTD' : 'Unggah TTD (PNG/JPG)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={onUploadImage}
                  className="hidden"
                />
              </label>
              {imageDataUrl && (
                <button
                  type="button"
                  onClick={onClearImage}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-rose-200 bg-white px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus</span>
                </button>
              )}
            </div>
          </div>
        )}

        {mode === 'qr' && (
          <div className="space-y-2.5 rounded-xl border border-blue-200 bg-white p-3">
            <div className="flex flex-wrap items-center gap-3">
              {qrImageDataUrl ? (
                <img
                  src={qrImageDataUrl}
                  alt={`Barcode TTD ${title}`}
                  className="h-16 max-w-[140px] object-contain rounded border border-blue-200 bg-white p-1 shrink-0"
                />
              ) : qrPreviewUrl ? (
                <img
                  src={qrPreviewUrl}
                  alt={`QR TTD ${title}`}
                  className="h-16 w-16 rounded border border-slate-100 shrink-0"
                />
              ) : (
                <div className="h-16 w-16 rounded bg-slate-100 shrink-0" />
              )}
              <div className="min-w-0 flex-1 text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-[#003B73]">
                  {qrImageDataUrl
                    ? 'Barcode / QR TTD Kustom (Gambar Diunggah)'
                    : 'Barcode QR TTD Digital Otomatis Aktif'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {qrImageDataUrl
                    ? `Gambar barcode TTD yang Anda unggah akan dicetak di kolom ${title} pada setiap laporan PDF.`
                    : `QR verifikasi otomatis tercetak pada kolom ${title} di setiap laporan PDF dengan nama `}
                  {!qrImageDataUrl && <strong>{nameValue || '(belum diisi)'}</strong>}
                  {!qrImageDataUrl && '.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3 text-xs font-semibold text-[#003B73] hover:bg-blue-100">
                <Upload className="h-3.5 w-3.5 text-[#00529B]" />
                <span>
                  {qrImageDataUrl
                    ? 'Ganti Gambar Barcode TTD'
                    : 'Upload Barcode TTD (PNG/JPG)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={onUploadQrImage}
                  className="hidden"
                />
              </label>
              {qrImageDataUrl && (
                <button
                  type="button"
                  onClick={onClearQrImage}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                  <span>Pakai QR Otomatis</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const ReportSignaturesEditor: React.FC<ReportSignaturesEditorProps> = ({
  value,
  schoolName,
  onChange,
  onError,
}) => {
  const [principalQrPreview, setPrincipalQrPreview] = useState('');
  const [viceQrPreview, setViceQrPreview] = useState('');
  const [adminQrPreview, setAdminQrPreview] = useState('');

  useEffect(() => {
    const buildPreview = async (role: string, name: string, nip: string) => {
      const payload = `TTD DIGITAL | ${role}: ${name || '-'} | ${nip ? `NIP/NIK: ${nip} | ` : ''}${schoolName}`;
      return await QRCode.toDataURL(payload, { width: 120, margin: 1 });
    };

    if (value.principalSignatureMode === 'qr') {
      void buildPreview('Kepala Sekolah', value.principalName, value.principalNip).then(
        setPrincipalQrPreview
      );
    }
    if (value.vicePrincipalSignatureMode === 'qr') {
      void buildPreview(
        'Wakil Kepala Sekolah Bidang Sarana Prasarana',
        value.vicePrincipalSarprasName,
        value.vicePrincipalNip
      ).then(setViceQrPreview);
    }
    if (value.adminSarprasSignatureMode === 'qr') {
      void buildPreview(
        'Admin Input Sarana Prasarana',
        value.adminSarprasName,
        value.adminSarprasNip
      ).then(setAdminQrPreview);
    }
  }, [
    schoolName,
    value.principalSignatureMode,
    value.principalName,
    value.principalNip,
    value.vicePrincipalSignatureMode,
    value.vicePrincipalSarprasName,
    value.vicePrincipalNip,
    value.adminSarprasSignatureMode,
    value.adminSarprasName,
    value.adminSarprasNip,
  ]);

  const handleUploadForRole =
    (role: 'principal' | 'vice' | 'admin') =>
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        const compressed = await compressImageFile(file, 480, 0.88);
        if (role === 'principal') {
          onChange({
            ...value,
            principalSignatureImage: compressed,
            principalSignatureMode: 'image',
          });
        } else if (role === 'vice') {
          onChange({
            ...value,
            vicePrincipalSignatureImage: compressed,
            vicePrincipalSignatureMode: 'image',
          });
        } else {
          onChange({
            ...value,
            adminSarprasSignatureImage: compressed,
            adminSarprasSignatureMode: 'image',
          });
        }
      } catch (err) {
        onError?.(err instanceof Error ? err.message : 'Gagal memproses gambar tanda tangan.');
      }
    };

  const handleUploadQrForRole =
    (role: 'principal' | 'vice' | 'admin') =>
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        const compressed = await compressImageFile(file, 420, 0.9);
        if (role === 'principal') {
          onChange({
            ...value,
            principalQrImage: compressed,
            principalSignatureMode: 'qr',
          });
        } else if (role === 'vice') {
          onChange({
            ...value,
            vicePrincipalQrImage: compressed,
            vicePrincipalSignatureMode: 'qr',
          });
        } else {
          onChange({
            ...value,
            adminSarprasQrImage: compressed,
            adminSarprasSignatureMode: 'qr',
          });
        }
      } catch (err) {
        onError?.(err instanceof Error ? err.message : 'Gagal memproses gambar barcode TTD.');
      }
    };

  return (
    <div className="space-y-4">
      <div className="max-w-sm">
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Kota / Tempat Tanggal Laporan
        </label>
        <input
          type="text"
          value={value.reportCity}
          onChange={(e) => onChange({ ...value, reportCity: e.target.value })}
          placeholder="Contoh: Jakarta / Tangerang"
          className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
        />
      </div>

      <RoleSignatureBlock
        title="1. Kepala Sekolah"
        roleDesc="Tampil di kolom tanda tangan Kepala Sekolah (Mengetahui) pada setiap laporan PDF."
        nameLabel="Nama Kepala Sekolah"
        nameValue={value.principalName}
        nipValue={value.principalNip}
        mode={value.principalSignatureMode}
        imageDataUrl={value.principalSignatureImage}
        qrImageDataUrl={value.principalQrImage ?? null}
        qrPreviewUrl={principalQrPreview}
        namePlaceholder="Contoh: Drs. Antonius ..., M.Pd"
        onNameChange={(val) => onChange({ ...value, principalName: val })}
        onNipChange={(val) => onChange({ ...value, principalNip: val })}
        onModeChange={(mode) => onChange({ ...value, principalSignatureMode: mode })}
        onUploadImage={handleUploadForRole('principal')}
        onClearImage={() =>
          onChange({ ...value, principalSignatureImage: null, principalSignatureMode: 'blank' })
        }
        onUploadQrImage={handleUploadQrForRole('principal')}
        onClearQrImage={() => onChange({ ...value, principalQrImage: null })}
      />

      <RoleSignatureBlock
        title="2. Wakil Kepala Sekolah Bidang Sarana Prasarana"
        roleDesc="Tampil di kolom tengah tanda tangan Wakasek Bidang Sarana Prasarana."
        nameLabel="Nama Wakil Kepsek Bid. Sarana Prasarana"
        nameValue={value.vicePrincipalSarprasName}
        nipValue={value.vicePrincipalNip}
        mode={value.vicePrincipalSignatureMode}
        imageDataUrl={value.vicePrincipalSignatureImage}
        qrImageDataUrl={value.vicePrincipalQrImage ?? null}
        qrPreviewUrl={viceQrPreview}
        namePlaceholder="Contoh: Maria ..., S.Pd"
        onNameChange={(val) => onChange({ ...value, vicePrincipalSarprasName: val })}
        onNipChange={(val) => onChange({ ...value, vicePrincipalNip: val })}
        onModeChange={(mode) => onChange({ ...value, vicePrincipalSignatureMode: mode })}
        onUploadImage={handleUploadForRole('vice')}
        onClearImage={() =>
          onChange({
            ...value,
            vicePrincipalSignatureImage: null,
            vicePrincipalSignatureMode: 'blank',
          })
        }
        onUploadQrImage={handleUploadQrForRole('vice')}
        onClearQrImage={() => onChange({ ...value, vicePrincipalQrImage: null })}
      />

      <RoleSignatureBlock
        title="3. Admin Input Sarana Prasarana"
        roleDesc="Tampil di kolom kanan tanda tangan Admin Input Sarana Prasarana."
        nameLabel="Nama Admin Input Sarana Prasarana"
        nameValue={value.adminSarprasName}
        nipValue={value.adminSarprasNip}
        mode={value.adminSarprasSignatureMode}
        imageDataUrl={value.adminSarprasSignatureImage}
        qrImageDataUrl={value.adminSarprasQrImage ?? null}
        qrPreviewUrl={adminQrPreview}
        namePlaceholder="Contoh: Antonius Seno Pratomo, S.Kom"
        onNameChange={(val) => onChange({ ...value, adminSarprasName: val })}
        onNipChange={(val) => onChange({ ...value, adminSarprasNip: val })}
        onModeChange={(mode) => onChange({ ...value, adminSarprasSignatureMode: mode })}
        onUploadImage={handleUploadForRole('admin')}
        onClearImage={() =>
          onChange({
            ...value,
            adminSarprasSignatureImage: null,
            adminSarprasSignatureMode: 'blank',
          })
        }
        onUploadQrImage={handleUploadQrForRole('admin')}
        onClearQrImage={() => onChange({ ...value, adminSarprasQrImage: null })}
      />
    </div>
  );
};
