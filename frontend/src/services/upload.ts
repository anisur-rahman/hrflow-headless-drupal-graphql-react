import { getCsrfToken } from './csrf';

export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  mimeType: string;
}

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const ALLOWED_EXTENSIONS = ['pdf', 'png', 'jpg', 'jpeg', 'docx', 'txt'];

/** Client-side pre-check; Drupal re-validates size, extension and content. */
export function validateFile(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return `Allowed file types: ${ALLOWED_EXTENSIONS.join(', ')}.`;
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return 'Files must be 10 MB or smaller.';
  }
  return null;
}

/** Uploads a file to Drupal private storage and returns its id. */
export async function uploadFile(file: File): Promise<UploadedFile> {
  const problem = validateFile(file);
  if (problem) {
    throw new Error(problem);
  }
  const body = new FormData();
  body.append('file', file);
  const response = await fetch('/api/files', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'X-CSRF-Token': await getCsrfToken() },
    body,
  });
  const json = (await response.json().catch(() => ({}))) as Partial<UploadedFile> & { error?: string };
  if (!response.ok || !json.id) {
    throw new Error(json.error ?? 'Upload failed.');
  }
  return json as UploadedFile;
}
