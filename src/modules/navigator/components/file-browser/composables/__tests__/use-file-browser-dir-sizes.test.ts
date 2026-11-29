// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Sigma File Manager contributors

import { describe, expect, it } from 'vitest';
import type { DirEntry } from '@/types/dir-entry';
import { getPrioritizedDirSizeEntries } from '../use-file-browser-dir-sizes';

describe('getPrioritizedDirSizeEntries', () => {
  it('requests the folders on screen before the first folders of the listing', () => {
    const hiddenFolders = Array.from({ length: 60 }, (_, index) =>
      createFolder(`.config-${index}`),
    );
    const visibleFolders = [createFolder('Documents'), createFolder('Downloads')];

    const entries = getPrioritizedDirSizeEntries(visibleFolders, hiddenFolders, 50);

    expect(entries).toHaveLength(50);
    expect(entries[0]?.name).toBe('Documents');
    expect(entries[1]?.name).toBe('Downloads');
    expect(entries[2]?.name).toBe('.config-0');
  });

  it('skips files and does not request a visible folder twice', () => {
    const photos = createFolder('photos');
    const entries = getPrioritizedDirSizeEntries(
      [photos, createFile('notes.txt')],
      [photos, createFolder('music')],
      50,
    );

    expect(entries.map(entry => entry.path)).toEqual(['/home/photos', '/home/music']);
  });
});

function createFolder(name: string): DirEntry {
  return createEntry(name, true);
}

function createFile(name: string): DirEntry {
  return createEntry(name, false);
}

function createEntry(name: string, isDirectory: boolean): DirEntry {
  return {
    name,
    ext: null,
    path: `/home/${name}`,
    size: 0,
    item_count: null,
    modified_time: 0,
    accessed_time: 0,
    created_time: 0,
    mime: null,
    is_file: !isDirectory,
    is_dir: isDirectory,
    is_symlink: false,
    is_hidden: false,
  };
}
