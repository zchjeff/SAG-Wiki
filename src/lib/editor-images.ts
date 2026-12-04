import type {Editor} from '@tiptap/core';
import {get} from 'svelte/store';
import {api} from './api';
import {t} from './i18n';

export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const imageExtension = /\.(?:png|jpe?g|gif|webp|svg)$/i;

function isImage(file: File) {
  return file.type.startsWith('image/') || (!file.type && imageExtension.test(file.name));
}

/** Image files from a paste or drop, including files exposed through clipboard items. */
export function imageFilesFrom(data: DataTransfer | null | undefined): File[] {
  if (!data) return [];
  const files = Array.from(data.files ?? []).filter(isImage);
  if (files.length) return files;
  return Array.from(data.items ?? [])
    .filter(item => item.kind === 'file' && (!item.type || item.type.startsWith('image/')))
    .map(item => item.getAsFile())
    .filter((file): file is File => !!file && isImage(file));
}

export function canInsertImages(saved: boolean, directory: string) {
  return saved && !!directory;
}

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
 * Saves images next to the document and inserts one Markdown image node per file.
 *
 * All nodes go into a single transaction, so one undo removes the whole paste.
 * Returns false when the list contains nothing that can be inserted.
 */
export async function insertImageFiles(
  editor: Editor,
  directory: string,
  files: File[],
  options: { position?: number; notify: (message: string) => void },
): Promise<boolean> {
  const images = files.filter(isImage);
  if (!images.length) return false;
  const saved: string[] = [];
  for (const file of images) {
    if (file.size > MAX_IMAGE_BYTES) {
      options.notify(get(t)('图片超过 20 MiB，无法插入'));
      continue;
    }
    try {
      const data = await fileData(file);
      saved.push(await api<string>('save_image', {directory, name: file.name || null, data}));
    } catch (error) {
      options.notify(get(t)(String(error)));
    }
  }
  if (!saved.length) return true;
  const nodes = saved.map(src => ({type: 'image', attrs: {src, alt: src.split('/').pop()}}));
  editor.chain().focus().insertContentAt(options.position ?? editor.state.selection.from, nodes).run();
  return true;
}