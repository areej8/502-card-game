import { deviceStorage } from '../storage/device-storage';
import { createFirebaseHistory } from './firebase-history';
import { createHistoryService } from './history-service';
import { createHistoryStore } from './history-store';

const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim();
const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim();
const remote = projectId && apiKey
  ? createFirebaseHistory({ projectId, apiKey }, deviceStorage)
  : undefined;

export const history = createHistoryService(createHistoryStore(deviceStorage), remote);
