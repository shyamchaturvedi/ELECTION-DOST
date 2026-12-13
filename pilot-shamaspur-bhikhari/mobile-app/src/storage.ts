import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SurveyEntry } from './types';
import { API_BASE_URL } from './config';

// Offline-first: pehle phone me save, net aate hi backend pe sync (jab API_URL milega)
const KEY = 'shamaspur_surveys_v1';

export async function loadEntries(): Promise<SurveyEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SurveyEntry[]) : [];
  } catch {
    return [];
  }
}

export async function saveEntry(entry: SurveyEntry): Promise<SurveyEntry[]> {
  const all = await loadEntries();
  all.push(entry);
  await AsyncStorage.setItem(KEY, JSON.stringify(all));
  return all;
}

export async function syncPending(): Promise<number> {
  if (!API_BASE_URL) return 0; // demo mode: sirf local save
  const all = await loadEntries();
  const pending = all.filter((e) => !e.synced);
  if (!pending.length) return 0;
  const res = await fetch(`${API_BASE_URL}/surveys`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(pending),
  });
  if (!res.ok) throw new Error(`Sync failed: ${res.status}`);
  const done = new Set(pending.map((e) => `${e.mobile}-${e.createdAt}`));
  const updated = all.map((e) =>
    done.has(`${e.mobile}-${e.createdAt}`) ? { ...e, synced: true } : e,
  );
  await AsyncStorage.setItem(KEY, JSON.stringify(updated));
  return pending.length;
}
