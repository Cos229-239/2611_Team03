import { Platform } from 'react-native';

export async function compressPhotoUri(uri: string): Promise<string> {
  if (Platform.OS !== 'web' || typeof document === 'undefined' || !uri) {
    return uri;
  }

  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxWidth = 640;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(uri);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      } catch {
        resolve(uri);
      }
    };
    img.onerror = () => resolve(uri);
    img.src = uri;
  });
}

export function pickWebPhotoFile(): Promise<string> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve('');
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        resolve('');
        return;
      }
      const reader = new FileReader();
      reader.onload = async () => {
        const raw = typeof reader.result === 'string' ? reader.result : '';
        resolve(raw ? await compressPhotoUri(raw) : '');
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    };
    input.click();
  });
}