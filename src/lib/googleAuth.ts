export function getAccessToken(): string | null {
  return null;
}

export function clearWorkspaceAccessToken(): void {
  // No-op: sinkronisasi menggunakan URL Google Apps Script Web App
}

export async function requestGoogleWorkspaceToken(): Promise<string> {
  throw new Error(
    'Tempel "URL Google Apps Script Web App" di pengaturan Koneksi Google Spreadsheet untuk mengirim atau menyinkronkan data.'
  );
}
