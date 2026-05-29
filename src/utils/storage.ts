import { useEffect, useState } from 'react';
import { initialData } from '../data/mockData';
import { mergeOrderSheetInventory } from '../data/orderSheetInventory';
import type { AppData } from '../types';

const STORAGE_KEY = 'neeko-eventos-data-v1';
const SAVED_AT_KEY = 'neeko-eventos-saved-at-v1';
const BACKUP_APP_ID = 'neeko-eventos';
const ORDER_SHEET_IMPORT_KEY = 'neeko-eventos-order-sheet-import-2026-05-27';
const ZERO_ON_HAND_MIGRATION_KEY = 'neeko-eventos-zero-on-hand-2026-05-27';

interface WorkspaceBackup {
  app: typeof BACKUP_APP_ID;
  version: 1;
  exportedAt: string;
  data: AppData;
}

function normalizeData(data: Partial<AppData>): AppData {
  return {
    events: Array.isArray(data.events) ? data.events : initialData.events,
    drinks: Array.isArray(data.drinks) ? data.drinks : initialData.drinks,
    inventory: Array.isArray(data.inventory) ? data.inventory : initialData.inventory,
    quotes: Array.isArray(data.quotes) ? data.quotes : initialData.quotes,
    leads: Array.isArray(data.leads) ? data.leads : initialData.leads,
  };
}

function zeroOnHand(data: AppData): AppData {
  return {
    ...data,
    inventory: data.inventory.map((item) => ({
      ...item,
      currentAmount: 0,
    })),
  };
}

export function usePersistentStore() {
  const [data, setData] = useState<AppData>(() => {
    if (typeof window === 'undefined') {
      return initialData;
    }

    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return initialData;
    }

    try {
      return normalizeData(JSON.parse(stored) as Partial<AppData>);
    } catch {
      return initialData;
    }
  });
  const [lastSavedAt, setLastSavedAt] = useState<string>(() => {
    if (typeof window === 'undefined') {
      return '';
    }

    return window.localStorage.getItem(SAVED_AT_KEY) ?? '';
  });

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    const savedAt = new Date().toISOString();
    window.localStorage.setItem(SAVED_AT_KEY, savedAt);
    setLastSavedAt(savedAt);
  }, [data]);

  useEffect(() => {
    if (window.localStorage.getItem(ORDER_SHEET_IMPORT_KEY)) {
      return;
    }

    setData((current) => ({
      ...current,
      inventory: mergeOrderSheetInventory(current.inventory),
    }));
    window.localStorage.setItem(ORDER_SHEET_IMPORT_KEY, 'imported');
  }, []);

  useEffect(() => {
    if (window.localStorage.getItem(ZERO_ON_HAND_MIGRATION_KEY)) {
      return;
    }

    setData((current) => zeroOnHand(current));
    window.localStorage.setItem(ZERO_ON_HAND_MIGRATION_KEY, 'complete');
  }, []);

  const resetData = () => {
    setData(zeroOnHand(initialData));
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(SAVED_AT_KEY);
    setLastSavedAt('');
  };

  const importData = (nextData: AppData) => {
    setData(normalizeData(nextData));
  };

  const importOrderSheet = () => {
    setData((current) => ({
      ...current,
      inventory: mergeOrderSheetInventory(current.inventory),
    }));
    window.localStorage.setItem(ORDER_SHEET_IMPORT_KEY, 'imported');
  };

  return { data, setData, resetData, importData, importOrderSheet, lastSavedAt };
}

export function makeId(prefix: string) {
  return `${prefix}-${crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)}`;
}

export function createWorkspaceBackup(data: AppData): WorkspaceBackup {
  return {
    app: BACKUP_APP_ID,
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function serializeWorkspaceBackup(data: AppData) {
  return JSON.stringify(createWorkspaceBackup(data), null, 2);
}

export function parseWorkspaceBackup(raw: string): AppData {
  const parsed = JSON.parse(raw) as WorkspaceBackup | Partial<AppData>;

  if ('app' in parsed && parsed.app === BACKUP_APP_ID && 'data' in parsed) {
    return normalizeData(parsed.data);
  }

  return normalizeData(parsed as Partial<AppData>);
}
