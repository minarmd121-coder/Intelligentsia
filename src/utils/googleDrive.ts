const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';

export async function getAccessToken(): Promise<string | null> {
  // In a real app, this should hook into your Firebase Auth token management
  // For this MVP, we assume the token is available or managed elsewhere.
  // This is a placeholder.
  return null;
}

export async function findOrCreateFolder(folderName: string, accessToken: string): Promise<string> {
  // Check if folder exists
  const listRes = await fetch(
    `${DRIVE_API_BASE}/files?q=name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const listData = await listRes.json();
  if (listData.files && listData.files.length > 0) {
    return listData.files[0].id;
  }

  // Create folder
  const createRes = await fetch(`${DRIVE_API_BASE}/files`, {
    method: 'POST',
    headers: { 
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder'
    })
  });
  const createData = await createRes.json();
  return createData.id;
}

export async function uploadData(folderId: string, fileName: string, data: any, accessToken: string) {
  const file = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const metadata = { name: fileName, parents: [folderId] };
  const formData = new FormData();
  formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  formData.append('file', file);

  await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: formData
  });
}
