import React from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export const NativeAuthRelayView: React.FC = () => {
  const handleBackToApp = () => {
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#00529B] via-[#003B73] to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-white/20 bg-white p-6 sm:p-8 shadow-2xl space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#00529B] text-white shadow-md">
          <ShieldCheck className="h-7 w-7" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-lg font-extrabold text-slate-900">
            Autentikasi MAS.T3R Menggunakan Google Spreadsheet / AppSheet
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            Aplikasi kini menggunakan akun pengguna yang dikelola di Google Spreadsheet atau AppSheet tanpa memerlukan login Firebase terpisah. Silakan kembali ke layar utama untuk masuk.
          </p>
        </div>

        <button
          type="button"
          onClick={handleBackToApp}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#00529B] px-4 text-sm font-bold text-white hover:bg-[#003B73]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Aplikasi MAS.T3R</span>
        </button>
      </div>
    </div>
  );
};
