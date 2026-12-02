import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan tidak terduga pada aplikasi.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-lg space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900">
                  Terjadi Gangguan Sistem
                </h1>
                <p className="text-xs text-slate-500">
                  Aplikasi mengalami kesalahan akses atau sinkronisasi data.
                </p>
              </div>
            </div>
            <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 break-words">
              {this.state.message}
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#00529B] px-4 text-sm font-semibold text-white hover:bg-[#003B73] transition"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Muat Ulang Aplikasi</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.localStorage.removeItem('mast3r_nav_state_v1');
                    window.localStorage.removeItem('mast3r_user_session_v1');
                    window.location.hash = '';
                  } catch {
                    // Ignore storage errors
                  }
                  window.location.reload();
                }}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
              >
                <span>Bersihkan Cache Navigasi & Muat Ulang</span>
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
