import Dexie, { type EntityTable } from 'dexie';
import type { ReferralRecord, ReferralStatus } from '../types/screening';

class NetraScreenDatabase extends Dexie {
  referrals!: EntityTable<ReferralRecord, 'id'>;

  constructor(name = 'NetraScreenDB') {
    super(name);
    this.version(1).stores({
      referrals: '++id, risk, status, createdAt, nameOrId, village',
    });
    this.version(2).stores({
      referrals: '++id, risk, status, createdAt, nameOrId, village, matchedReferenceId',
    });
  }
}

export const db = new NetraScreenDatabase();

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.storage &&
      typeof navigator.storage.persist === 'function'
    ) {
      return await navigator.storage.persist();
    }
  } catch {
    // Ignore storage persistence errors on unsupported environments
  }
  return false;
}

export async function listReferralsFromDb(
  database: NetraScreenDatabase = db,
): Promise<ReferralRecord[]> {
  return database.referrals.toArray();
}

export async function addReferralToDb(
  record: Omit<ReferralRecord, 'id'>,
  database: NetraScreenDatabase = db,
): Promise<number> {
  void requestPersistentStorage();
  const id = await database.referrals.add(record);
  if (typeof id !== 'number') {
    throw new Error('IndexedDB did not return a numeric record ID.');
  }
  return id;
}

export async function updateReferralStatusInDb(
  id: number,
  status: ReferralStatus,
  database: NetraScreenDatabase = db,
): Promise<void> {
  await database.referrals.update(id, { status });
}

export async function deleteReferralFromDb(
  id: number,
  database: NetraScreenDatabase = db,
): Promise<void> {
  await database.referrals.delete(id);
}

export async function clearAllReferralsInDb(
  database: NetraScreenDatabase = db,
): Promise<void> {
  await database.referrals.clear();
}

export function sortReferrals(records: ReferralRecord[]): ReferralRecord[] {
  return [...records].sort((a, b) => {
    if (a.risk !== b.risk) {
      return a.risk === 'higher' ? -1 : 1;
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function createDemoReferralRecords(): Omit<ReferralRecord, 'id'>[] {
  const now = Date.now();
  return [
    {
      nameOrId: 'Demo Child A (Test)',
      ageValue: 18,
      ageUnit: 'months',
      ageMonths: 18,
      village: 'Demo Hamlet East',
      createdAt: new Date(now - 3600_000).toISOString(),
      score: 0.82,
      risk: 'higher',
      status: 'Pending',
      thumbnailDataUrl: '',
      isMock: true,
      isDemoData: true,
    },
    {
      nameOrId: 'डेमो बच्चा ब (नमूना)',
      ageValue: 32,
      ageUnit: 'months',
      ageMonths: 32,
      village: 'डेमो वार्ड 2',
      createdAt: new Date(now - 7200_000).toISOString(),
      score: 0.76,
      risk: 'higher',
      status: 'Referred',
      thumbnailDataUrl: '',
      isMock: true,
      isDemoData: true,
    },
    {
      nameOrId: 'Demo Child C (Test)',
      ageValue: 4,
      ageUnit: 'years',
      ageMonths: 48,
      village: 'Demo Hamlet West',
      createdAt: new Date(now - 1800_000).toISOString(),
      score: 0.21,
      risk: 'low',
      status: 'Tested',
      thumbnailDataUrl: '',
      isMock: true,
      isDemoData: true,
    },
  ];
}
