import { google } from 'googleapis';

let driveClient = null;

export function getDriveClient() {
  if (!driveClient) {
    driveClient = google.drive({
      version: 'v3',
      auth: process.env.GOOGLE_API_KEY,
    });
  }
  return driveClient;
}

export async function listFiles(params) {
  const drive = getDriveClient();
  const response = await drive.files.list(params);
  return response.data;
}

export async function getFile(fileId, fields) {
  const drive = getDriveClient();
  const response = await drive.files.get({ fileId, fields, key: process.env.GOOGLE_API_KEY });
  return response.data;
}

export async function downloadFile(fileId) {
  const drive = getDriveClient();
  const response = await drive.files.get(
    { fileId, alt: 'media' },
    { responseType: 'stream' }
  );
  return response;
}
