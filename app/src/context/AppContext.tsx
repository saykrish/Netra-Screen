import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TRANSLATIONS, type Translations } from '../i18n/translations';
import {
  addReferralToDb,
  clearAllReferralsInDb,
  createDemoReferralRecords,
  db,
  deleteReferralFromDb,
  listReferralsFromDb,
  sortReferrals,
  updateReferralStatusInDb,
} from '../services/referralsDb';
import type {
  Language,
  PersonDetails,
  ReferralRecord,
  ReferralStatus,
  ScreeningPrediction,
} from '../types/screening';

export type OfflineCacheState = 'caching' | 'ready' | 'unavailable';

interface ScreeningSession {
  person: PersonDetails | null;
  croppedPhotoDataUrl: string | null;
  thumbnailDataUrl: string | null;
  prediction: ScreeningPrediction | null;
  savedRecordId: number | null;
}

interface AppContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: Translations;
  isOnline: boolean;
  offlineCacheState: OfflineCacheState;
  setOfflineCacheState: (state: OfflineCacheState) => void;
  session: ScreeningSession;
  setPerson: (person: PersonDetails) => void;
  setScreeningOutcome: (payload: {
    croppedPhotoDataUrl: string;
    thumbnailDataUrl: string;
    prediction: ScreeningPrediction;
  }) => void;
  markSaved: (recordId: number) => void;
  resetSession: () => void;
  referrals: ReferralRecord[];
  addReferral: (record: Omit<ReferralRecord, 'id'>) => Promise<number>;
  updateReferralStatus: (id: number, status: ReferralStatus) => Promise<void>;
  deleteReferral: (id: number) => Promise<void>;
  clearAllReferrals: () => Promise<void>;
  loadDemoReferrals: () => Promise<void>;
  storageError: string | null;
  clearStorageError: () => void;
}

const INITIAL_SESSION: ScreeningSession = {
  person: null,
  croppedPhotoDataUrl: null,
  thumbnailDataUrl: null,
  prediction: null,
  savedRecordId: null,
};

const AppContext = createContext<AppContextValue | null>(null);

const LANGUAGE_STORAGE_KEY = 'netrascreen_lang';

function formatStorageError(err: unknown): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'Could not access device IndexedDB storage.';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      return saved === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [offlineCacheState, setOfflineCacheState] = useState<OfflineCacheState>('unavailable');
  const [session, setSession] = useState<ScreeningSession>(INITIAL_SESSION);
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [storageError, setStorageError] = useState<string | null>(null);

  const isMountedRef = React.useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const reloadReferrals = useCallback(async () => {
    try {
      const rows = await listReferralsFromDb();
      if (!isMountedRef.current) return;
      setReferrals(sortReferrals(rows));
      setStorageError(null);
    } catch (err) {
      if (!isMountedRef.current) return;
      setStorageError(formatStorageError(err));
    }
  }, []);

  useEffect(() => {
    void reloadReferrals();
  }, [reloadReferrals]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // Ignore storage failures for language preference
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === 'en' ? 'hi' : 'en');
  }, [language, setLanguage]);

  useEffect(() => {
    document.documentElement.lang = language === 'hi' ? 'hi' : 'en';
  }, [language]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleOfflineState = (event: Event) => {
      const detail = (event as CustomEvent<OfflineCacheState>).detail;
      if (detail === 'caching' || detail === 'ready' || detail === 'unavailable') {
        setOfflineCacheState(detail);
      }
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('netrascreen-offline-state', handleOfflineState);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('netrascreen-offline-state', handleOfflineState);
    };
  }, []);

  const setPerson = useCallback((person: PersonDetails) => {
    setSession({
      person,
      croppedPhotoDataUrl: null,
      thumbnailDataUrl: null,
      prediction: null,
      savedRecordId: null,
    });
  }, []);

  const setScreeningOutcome = useCallback(
    (payload: {
      croppedPhotoDataUrl: string;
      thumbnailDataUrl: string;
      prediction: ScreeningPrediction;
    }) => {
      setSession((prev) => ({
        ...prev,
        croppedPhotoDataUrl: payload.croppedPhotoDataUrl,
        thumbnailDataUrl: payload.thumbnailDataUrl,
        prediction: payload.prediction,
        savedRecordId: null,
      }));
    },
    [],
  );

  const markSaved = useCallback((recordId: number) => {
    setSession((prev) => ({ ...prev, savedRecordId: recordId }));
  }, []);

  const resetSession = useCallback(() => {
    setSession(INITIAL_SESSION);
  }, []);

  const clearStorageError = useCallback(() => {
    setStorageError(null);
  }, []);

  const addReferral = useCallback(
    async (record: Omit<ReferralRecord, 'id'>) => {
      try {
        const id = await addReferralToDb(record);
        await reloadReferrals();
        return id;
      } catch (err) {
        setStorageError(formatStorageError(err));
        throw err;
      }
    },
    [reloadReferrals],
  );

  const updateReferralStatus = useCallback(
    async (id: number, status: ReferralStatus) => {
      try {
        await updateReferralStatusInDb(id, status);
        await reloadReferrals();
      } catch (err) {
        setStorageError(formatStorageError(err));
      }
    },
    [reloadReferrals],
  );

  const deleteReferral = useCallback(
    async (id: number) => {
      try {
        await deleteReferralFromDb(id);
        await reloadReferrals();
      } catch (err) {
        setStorageError(formatStorageError(err));
      }
    },
    [reloadReferrals],
  );

  const clearAllReferrals = useCallback(async () => {
    try {
      await clearAllReferralsInDb();
      setReferrals([]);
      setStorageError(null);
    } catch (err) {
      setStorageError(formatStorageError(err));
    }
  }, []);

  const loadDemoReferrals = useCallback(async () => {
    try {
      const demoRows = createDemoReferralRecords();
      await db.referrals.bulkAdd(demoRows);
      await reloadReferrals();
    } catch (err) {
      setStorageError(formatStorageError(err));
    }
  }, [reloadReferrals]);

  const value = useMemo<AppContextValue>(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
      t: TRANSLATIONS[language],
      isOnline,
      offlineCacheState,
      setOfflineCacheState,
      session,
      setPerson,
      setScreeningOutcome,
      markSaved,
      resetSession,
      referrals,
      addReferral,
      updateReferralStatus,
      deleteReferral,
      clearAllReferrals,
      loadDemoReferrals,
      storageError,
      clearStorageError,
    }),
    [
      language,
      setLanguage,
      toggleLanguage,
      isOnline,
      offlineCacheState,
      session,
      setPerson,
      setScreeningOutcome,
      markSaved,
      resetSession,
      referrals,
      addReferral,
      updateReferralStatus,
      deleteReferral,
      clearAllReferrals,
      loadDemoReferrals,
      storageError,
      clearStorageError,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
