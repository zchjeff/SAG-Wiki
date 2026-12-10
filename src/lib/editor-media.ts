import {get} from 'svelte/store';
import {api} from './api';
import {t} from './i18n';
import {MAX_IMAGE_BYTES} from './editor-images';

function fileData(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const value = String(reader.result ?? '');
      const comma = value.indexOf(',');
      if (comma < 0) reject(new Error('图片内容无效'));
      else resolve(value.slice(comma + 1));
    };
    reader.onerror = () => reject(reader.error ?? new Error('无法读取图片'));
    reader.readAsDataURL(file);
  });
}

/**
 * Saves one replacement image beside the document and returns its Markdown path.
 * Returns null after reporting why the file could not be saved.
 */
export async function saveImageFile(
  file: File,
  directory: string,
  notify: (message: string) => void,
): Promise<string | null> {
  if (!file.type.startsWith('image/')) {
    notify(get(t)('只能替换为图片文件'));
    return null;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    notify(get(t)('图片超过 20 MiB，无法插入'));
    return null;
  }
  try {
    const data = await fileData(file);
    return await api<string>('save_image', {directory, name: file.name || null, data});
  } catch (error) {
    notify(get(t)(String(error)));
    return null;
  }
}
