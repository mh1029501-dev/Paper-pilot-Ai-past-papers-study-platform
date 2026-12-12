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

// Direct browser -> Cloudinary signed upload (bypasses Vercel 4.5MB limit for large Book PDFs & Videos)
export async function uploadFileDirectToCloudinary(
  file,
  category = 'books',
  onProgress = null
) {
  const isPdf =
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf');
  const isVideo =
    file.type.startsWith('video/') ||
    /\.(mp4|webm|mov|m4v)$/i.test(file.name);

  const resourceType = isPdf ? 'raw' : isVideo ? 'video' : 'auto';

  const sig = await apiFetch('/upload/cloudinary-signature', {
    method: 'POST',
    body: JSON.stringify({ category, resourceType }),
  });

  const uploadUrl = `https://api.cloudinary.com/v1_1/${sig.cloudName}/${sig.resourceType}/upload`;
  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', sig.apiKey);
  formData.append('timestamp', String(sig.timestamp));
  formData.append('signature', sig.signature);
  formData.append('folder', sig.folder);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', uploadUrl);

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && typeof onProgress === 'function') {
        const pct = Math.round((evt.loaded / evt.total) * 100);
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) {
          resolve({
            url: data.secure_url,
            publicId: data.public_id || '',
            bytes: data.bytes || file.size || 0,
            originalFileName: file.name,
          });
        } else {
          reject(
            new Error(
              data?.error?.message || `Cloudinary upload failed (${xhr.status})`
            )
          );
        }
      } catch {
        reject(new Error('Invalid response from Cloudinary upload.'));
      }
    };

    xhr.onerror = () =>
      reject(new Error('Network error while uploading file to Cloudinary.'));
    xhr.send(formData);
  });
}