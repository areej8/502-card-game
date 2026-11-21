import type { KeyValueStorage } from '../storage/key-value.ts';
import { isMatchRecord, newestFirst, type MatchRecord } from './history-store.ts';

type Config = { projectId: string; apiKey: string };
type Session = { uid: string; token: string; expiresAt: number };
type SignUpResponse = { localId: string; idToken: string; refreshToken: string; expiresIn: string };
type RefreshResponse = { user_id: string; id_token: string; refresh_token: string; expires_in: string };
type Value = { stringValue: string } | { integerValue: string } | { booleanValue: boolean } |
  { arrayValue: { values?: Value[] } } | { mapValue: { fields?: Fields } };
type Fields = { [key: string]: Value };
type Document = { fields?: Fields };
type DocumentsPage = { documents?: Document[]; nextPageToken?: string };
type FirebaseErrorResponse = { error?: { status?: string; message?: string } };

async function firebaseError(response: Response, stage: 'Authentication' | 'Firestore') {
  const body = await response.json().catch(() => null) as FirebaseErrorResponse | null;
  const message = body?.error?.message;
  const code = stage === 'Authentication' && typeof message === 'string'
    ? message.split(' : ')[0]
    : body?.error?.status;
  const safeCode = typeof code === 'string' && /^[A-Z][A-Z_0-9]{1,60}$/.test(code) ? ` ${code}` : '';
  const status = `${stage} failed (HTTP ${response.status}${safeCode}).`;
  if (stage === 'Authentication') {
    return new Error(`${status} Check the Firebase API key and that Anonymous sign-in is enabled.`);
  }
  if (response.status === 403) {
    return new Error(`${status} Check the user-scoped Firestore rules and project access.`);
  }
  if (response.status === 401) return new Error(`${status} Firebase rejected the authentication token.`);
  if (response.status === 404 || response.status === 400) {
    return new Error(`${status} Check the Firebase project ID and its default Firestore database.`);
  }
  return new Error(status);
}

function encode(value: unknown): Value {
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'number') return { integerValue: String(value) };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } };
  if (value && typeof value === 'object') return { mapValue: { fields: encodeFields(value) } };
  throw new Error('Unsupported match record field.');
}

function encodeFields(record: object): Fields {
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [key, encode(value)]));
}

function decode(value: Value): unknown {
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('booleanValue' in value) return value.booleanValue;
  if ('arrayValue' in value) return value.arrayValue.values?.map(decode) ?? [];
  if ('mapValue' in value) return decodeFields(value.mapValue.fields);
  throw new Error('Unsupported Firestore field.');
}

function decodeFields(fields?: Fields) {
  return Object.fromEntries(Object.entries(fields ?? {}).map(([key, value]) => [key, decode(value)]));
}

export function createFirebaseHistory(config: Config, storage: KeyValueStorage, fetcher: typeof fetch = fetch) {
  const project = encodeURIComponent(config.projectId);
  const key = encodeURIComponent(config.apiKey);
  const refreshKey = `502.firebase.${project}.refresh`;
  let session: Session | undefined;
  let signingIn: Promise<Session> | undefined;

  async function request<T>(url: string, init?: RequestInit): Promise<T> {
    const stage = url.startsWith('https://firestore.googleapis.com/') ? 'Firestore' : 'Authentication';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetcher(url, { ...init, signal: controller.signal }).catch(() => {
        throw new Error(`${stage} network request ${controller.signal.aborted ? 'timed out' : 'failed'}. Check your connection and retry.`);
      });
      if (!response.ok) throw await firebaseError(response, stage);
      return await response.json().catch(() => {
        throw new Error(`${stage} returned an unreadable response.`);
      }) as T;
    } finally {
      clearTimeout(timeout);
    }
  }

  async function authenticate(): Promise<Session> {
    const saved = await storage.getItem(refreshKey);
    let credentials: SignUpResponse;
    if (saved) {
      const refreshed = await request<RefreshResponse>(`https://securetoken.googleapis.com/v1/token?key=${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(saved)}`,
      });
      credentials = {
        localId: refreshed.user_id, idToken: refreshed.id_token,
        refreshToken: refreshed.refresh_token, expiresIn: refreshed.expires_in,
      };
    } else {
      credentials = await request<SignUpResponse>(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ returnSecureToken: true }),
      });
    }
    const { localId, idToken, refreshToken, expiresIn } = credentials;
    const expirySeconds = Number(expiresIn);
    if (!localId || !idToken || !refreshToken || !Number.isFinite(expirySeconds) || expirySeconds <= 0) {
      throw new Error('Firebase returned invalid session data.');
    }
    if (refreshToken !== saved) await storage.setItem(refreshKey, refreshToken);
    session = { uid: localId, token: idToken, expiresAt: Date.now() + expirySeconds * 1000 };
    return session;
  }

  async function connection() {
    if (!session || session.expiresAt - Date.now() < 60_000) {
      signingIn ??= authenticate().finally(() => { signingIn = undefined; });
      await signingIn;
    }
    if (!session) throw new Error('Firebase authentication is unavailable.');
    return {
      uid: session.uid,
      collection: `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/users/${encodeURIComponent(session.uid)}/matches`,
      headers: { Authorization: `Bearer ${session.token}` },
    };
  }

  return {
    async list() {
      const { collection, headers } = await connection();
      const records: MatchRecord[] = [];
      let pageToken: string | undefined;
      do {
        const query = 'pageSize=100&orderBy=completedAt%20desc' +
          (pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '');
        const page: DocumentsPage = await request<DocumentsPage>(`${collection}?${query}`, { headers });
        for (const item of page.documents ?? []) {
          const record = decodeFields(item.fields);
          if (!isMatchRecord(record)) throw new Error('Firebase returned an invalid match record.');
          records.push(record);
        }
        pageToken = page.nextPageToken;
      } while (pageToken);
      return newestFirst(records);
    },
    async save(record: MatchRecord) {
      const { collection, headers, uid } = await connection();
      await request(`${collection}/${encodeURIComponent(record.id)}`, {
        method: 'PATCH',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: encodeFields(record) }),
      });
      return `users/${uid}/matches/${record.id}`;
    },
  };
}
