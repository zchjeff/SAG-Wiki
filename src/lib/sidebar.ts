import {dirname, inside} from './domain';
import type {Entry, Root} from './types';

export const SIDEBAR_EXPANDED_KEY = 'sag.sidebar.expanded';

/** True when the backend no longer knows the folder (removed, renamed or unmounted). */
export function isMissingDirectoryError(error: unknown) {
  return /路径不可用|不在已添加的文件夹内|已从知识库移除|目录已从知识库移除/.test(String(error));
}

/**
 * Loads directory entries for the given folders, dropping the ones the backend
 * reports as gone instead of failing the whole refresh.
 */
export async function loadEntries(paths: string[], load: (path: string) => Promise<Entry[]>) {
  const loaded = await Promise.all(
    paths.map(async path => {
      try {
        return [path, await load(path)] as const;
      } catch (error) {
        if (!isMissingDirectoryError(error)) throw error;
        return null;
      }
    }),
  );
  const entries = loaded.filter((entry): entry is readonly [string, Entry[]] => entry !== null) as [string, Entry[]][];
  const found = new Set(entries.map(([path]) => path));
  return {entries, lost: new Set(paths.filter(path => !found.has(path)))};
}

/** Drops folders that disappeared or that `keep` no longer accepts. */
export function pruneFolders(folders: Set<string>, lost: Set<string>, keep: (path: string) => boolean) {
  return new Set([...folders].filter(path => !lost.has(path) && keep(path)));
}

export function persistExpanded(folders: Set<string>) {
  localStorage.setItem(SIDEBAR_EXPANDED_KEY, JSON.stringify([...folders]));
}

/** The folder's ancestors up to its root, outermost last. */
export function ancestorFolders(path: string, rootPath: string) {
  const folders: string[] = [];
  let current = dirname(path);
  while (current && inside(current, rootPath)) {
    folders.push(current);
    if (current === rootPath) break;
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return folders;
}

/** Expands the folders that reveal `path` (a newly created folder, say). */
export function revealFolder(path: string, folders: Set<string>, roots: Root[]) {
  const root = roots.find(root => inside(path, root.path));
  if (!root) return folders;
  return new Set([...folders, ...ancestorFolders(path, root.path)]);
}
