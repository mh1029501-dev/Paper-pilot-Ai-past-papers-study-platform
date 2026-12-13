import { upload } from '@vercel/blob/client';

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export function getStoredToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('paperpilot_token');
}

export function setStoredToken(token) {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem('paperpilot_token', token);
  } else {
    localStorage.removeItem('paperpilot_token');
  }
}

export async function apiFetch(path, options = {}) {
  const token = getStoredToken();
  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = Array.isArray(data.message)
      ? data.message[0]
      : data.message || data.error || 'Request failed';
    throw new Error(errMsg);
  }

  return data;
}

async function uploadToCloudinaryFallback(
  file,
  { folder = 'paperpilot/uploads', resourceType = 'auto', onProgress } = {},
) {
  const sig = await apiFetch('/upload/cloudinary-signature', {
    method: 'POST',
    body: JSON.stringify({ folder, resourceType }),
  });

  const uploadUrl = `https://api.cloudinary.com/v1_1/${sig.cloudName}/${sig.resourceType || resourceType}/upload`;
  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', sig.apiKey);
  formData.append('timestamp', String(sig.timestamp));
  formData.append('signature', sig.signature);
  formData.append('folder', sig.folder);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', uploadUrl);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const res = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && res.secure_url) {
          resolve({
            url: res.secure_url,
            publicId: res.public_id,
            bytes: res.bytes || file.size,
            originalFilename: res.original_filename || file.name,
          });
        } else {
          reject(
            new Error(
              res?.error?.message ||
                `Cloud upload failed with status ${xhr.status}`,
            ),
          );
        }
      } catch {
        reject(new Error('Invalid response from cloud upload server.'));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading file to cloud.'));
    };

    xhr.send(formData);
  });
}

export async function uploadFileDirectToCloudinary(
  file,
  { folder = 'paperpilot/uploads', resourceType = 'auto', onProgress } = {},
) {
  const token = getStoredToken();
  const safeFolder = (folder || 'paperpilot/uploads').replace(/^\/+|\/+$/g, '');
  const safeName = (file?.name || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
  const pathname = `${safeFolder}/${Date.now()}-${safeName}`;

  try {
    const blob = await upload(pathname, file, {
      access: 'public',
      handleUploadUrl: '/api/blob-upload',
      multipart: true,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      clientPayload: JSON.stringify({ token }),
      onUploadProgress: (progressEvent) => {
        if (typeof onProgress === 'function') {
          onProgress(Math.round(progressEvent?.percentage || 0));
        }
      },
    });

    if (typeof onProgress === 'function') {
      onProgress(100);
    }

    return {
      url: blob.url,
      publicId: blob.pathname || pathname,
      bytes: file.size,
      originalFilename: file.name,
    };
  } catch (err) {
    const msg = err?.message || '';
    const blobNotSetup =
      msg.includes('BLOB_NOT_CONFIGURED') ||
      msg.includes('503') ||
      msg.includes('BLOB_READ_WRITE_TOKEN');

    if (blobNotSetup && file.size <= 9.5 * 1024 * 1024) {
      return uploadToCloudinaryFallback(file, {
        folder,
        resourceType,
        onProgress,
      });
    }

    if (blobNotSetup) {
      throw new Error(
        'Bari file (10 MB se zyada) upload karne ke liye Vercel Dashboard -> paper-pilot-ai -> Storage -> Create Public Blob Store connect karein aur redeploy karein.',
      );
    }

    throw err;
  }
}