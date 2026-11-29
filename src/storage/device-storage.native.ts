import { Directory, File, Paths } from 'expo-file-system';
import type { KeyValueStorage } from './key-value';

function openFile(directory: Directory, key: string) {
  return new File(directory, encodeURIComponent(key));
}

export const deviceStorage: KeyValueStorage = {
  async getItem(key) {
    const directory = new Directory(Paths.document, 'card-club');
    const file = openFile(directory, key);
    return file.exists ? file.text() : null;
  },
  async setItem(key, value) {
    const directory = new Directory(Paths.document, 'card-club');
    directory.create({ idempotent: true, intermediates: true });
    const destination = openFile(directory, key);
    const temporary = openFile(directory, `${key}.tmp`);
    temporary.create({ overwrite: true });
    await temporary.write(value);
    await temporary.move(destination, { overwrite: true });
  },
};
