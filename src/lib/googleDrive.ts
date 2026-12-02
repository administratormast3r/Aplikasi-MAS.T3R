const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';

export interface DriveFileInfo {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
}

async function driveJson<T>(
  url: string,
  accessToken: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      message = body?.error?.message || message;
    } catch {
      // Ignore json parse failure
    }
    if (res.status === 401) {
      throw new Error('Sesi Google Anda berakhir. Silakan masuk kembali dengan Google.');
    }
    throw new Error(`Google Drive API: ${message}`);
  }

  return (await res.json()) as T;
}

export async function findOrCreateDriveFolder(
  accessToken: string,
  folderName: string,
  parentId?: string
): Promise<string> {
  const escapedName = folderName.replace(/'/g, "\\'");
  const parentClause = parentId ? ` and '${parentId}' in parents` : '';
  const q = encodeURIComponent(
    `mimeType='application/vnd.google-apps.folder' and name='${escapedName}' and trashed=false${parentClause}`
  );
  const existing = await driveJson<{ files?: DriveFileInfo[] }>(
    `${DRIVE_FILES_API}?q=${q}&fields=files(id,name)&pageSize=5`,
    accessToken
  );

  if (existing.files && existing.files.length > 0) {
    return existing.files[0].id;
  }

  const created = await driveJson<{ id: string }>(DRIVE_FILES_API, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
      ...(parentId ? { parents: [parentId] } : {}),
    }),
  });

  return created.id;
}

function dataUrlToBlob(dataUrl: string): { blob: Blob; mimeType: string; ext: string } {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);base64/);
  const mimeType = mimeMatch?.[1] || 'image/jpeg';
  const ext = mimeType.includes('png') ? 'png' : 'jpg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { blob: new Blob([bytes], { type: mimeType }), mimeType, ext };
}

export async function uploadImageDataUrlToDrive(
  accessToken: string,
  folderId: string,
  baseName: string,
  dataUrl: string,
  existingFileId?: string | null
): Promise<string> {
  const { blob, mimeType, ext } = dataUrlToBlob(dataUrl);
  const fileName = `${baseName}.${ext}`;

  const metadata = existingFileId
    ? { name: fileName, mimeType }
    : { name: fileName, mimeType, parents: [folderId] };

  const boundary = `mast3r_${Date.now().toString(36)}`;
  const delimiter = `--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const metaPart = `${delimiter}Content-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(
    metadata
  )}\r\n${delimiter}Content-Type: ${mimeType}\r\n\r\n`;

  const multipartBody = new Blob([metaPart, blob, closeDelimiter], {
    type: `multipart/related; boundary=${boundary}`,
  });

  const url = existingFileId
    ? `${DRIVE_UPLOAD_API}/${encodeURIComponent(existingFileId)}?uploadType=multipart&fields=id`
    : `${DRIVE_UPLOAD_API}?uploadType=multipart&fields=id`;

  const res = await fetch(url, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
  });

  if (!res.ok) {
    // If existingFileId was deleted in Drive, recreate cleanly
    if (existingFileId && res.status === 404) {
      return uploadImageDataUrlToDrive(accessToken, folderId, baseName, dataUrl, null);
    }
    throw new Error(`Gagal mengunggah gambar ke Google Drive (HTTP ${res.status}).`);
  }

  const json = (await res.json()) as { id: string };
  return json.id;
}

export async function downloadDriveImageAsDataUrl(
  accessToken: string,
  fileId: string
): Promise<string | null> {
  const res = await fetch(
    `${DRIVE_FILES_API}/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) return null;
  const blob = await res.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca gambar dari Google Drive.'));
    reader.readAsDataURL(blob);
  });
}

export async function uploadAssetPhotoViaOAuth(
  accessToken: string,
  driveFolderId: string | null | undefined,
  item: {
    id: string;
    code: string;
    photoDataUrl: string;
    drivePhotoFileId?: string | null;
  }
): Promise<{ driveFolderId: string; fileId: string; driveFileUrl: string }> {
  const rootFolderId =
    driveFolderId ||
    (await findOrCreateDriveFolder(accessToken, 'MAS.T3R - Database Sekolah'));
  const photosFolderId = await findOrCreateDriveFolder(
    accessToken,
    'Foto_Aset',
    rootFolderId
  );
  const safeCode = (item.code || 'aset').replace(/[^a-zA-Z0-9._-]/g, '_');
  const fileId = await uploadImageDataUrlToDrive(
    accessToken,
    photosFolderId,
    `${safeCode}-${item.id}`,
    item.photoDataUrl,
    item.drivePhotoFileId ?? null
  );
  return {
    driveFolderId: rootFolderId,
    fileId,
    driveFileUrl: `https://drive.google.com/file/d/${fileId}/view`,
  };
}

