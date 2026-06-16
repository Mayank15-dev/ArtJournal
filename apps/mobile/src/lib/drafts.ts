import AsyncStorage from '@react-native-async-storage/async-storage';
import type { EntryType } from '@artjournal/shared';

/**
 * Local draft persistence (mitigation R8). The in-progress composer is saved
 * locally so it survives app close, crash, or being offline — never lost before
 * it reaches the server. Keyed by entry id ('new' for the composer).
 */
export interface Draft {
  type: EntryType;
  body: string;
  savedAt: number;
}

const key = (id: string) => `draft:${id}`;

export async function saveDraft(id: string, draft: Omit<Draft, 'savedAt'>): Promise<void> {
  const payload: Draft = { ...draft, savedAt: Date.now() };
  await AsyncStorage.setItem(key(id), JSON.stringify(payload));
}

export async function loadDraft(id: string): Promise<Draft | null> {
  const raw = await AsyncStorage.getItem(key(id));
  return raw ? (JSON.parse(raw) as Draft) : null;
}

export async function clearDraft(id: string): Promise<void> {
  await AsyncStorage.removeItem(key(id));
}
