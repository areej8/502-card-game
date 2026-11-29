import type { KeyValueStorage } from './key-value';

export const deviceStorage: KeyValueStorage = {
  async getItem(key) { return localStorage.getItem(key); },
  async setItem(key, value) { localStorage.setItem(key, value); },
};
