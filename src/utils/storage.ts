import type { GeneratedPromptResult, HistoryEntry } from '../types/producer.ts';

const HISTORY_STORAGE_KEY = 'producer-electro-history-v1';
const AB_SLOTS_STORAGE_KEY = 'producer-electro-ab-v1';

export interface ABSlotItem {
  label: string;
  result: GeneratedPromptResult;
  savedAt?: string;
}

export type ABSlotsTuple = [ABSlotItem | null, ABSlotItem | null];

function isBrowserStorageAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function loadHistory(): HistoryEntry[] {
  if (!isBrowserStorageAvailable()) return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as HistoryEntry[];
  } catch {
    return [];
  }
}

export function saveHistory(entries: HistoryEntry[]): void {
  if (!isBrowserStorageAvailable()) return;
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore quota or serialization errors gracefully
  }
}

export function loadABSlots(): ABSlotsTuple {
  if (!isBrowserStorageAvailable()) return [null, null];
  try {
    const raw = window.localStorage.getItem(AB_SLOTS_STORAGE_KEY);
    if (!raw) return [null, null];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [null, null];
    const slotA = parsed[0] && typeof parsed[0] === 'object' ? (parsed[0] as ABSlotItem) : null;
    const slotB = parsed[1] && typeof parsed[1] === 'object' ? (parsed[1] as ABSlotItem) : null;
    return [slotA, slotB];
  } catch {
    return [null, null];
  }
}

export function saveABSlots(slots: ABSlotsTuple): void {
  if (!isBrowserStorageAvailable()) return;
  try {
    window.localStorage.setItem(AB_SLOTS_STORAGE_KEY, JSON.stringify(slots));
  } catch {
    // Ignore quota or serialization errors gracefully
  }
}
