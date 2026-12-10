import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../App';
import { AppProvider } from '../context/AppContext';
import { buildReferralsCsv, escapeCsvCell } from '../services/csvExport';
import {
  addReferralToDb,
  clearAllReferralsInDb,
  db,
  deleteReferralFromDb,
  listReferralsFromDb,
  sortReferrals,
  updateReferralStatusInDb,
} from '../services/referralsDb';
import type { ReferralRecord } from '../types/screening';

describe('Dexie Referral Storage, History & CSV Export', () => {
  beforeEach(async () => {
    await clearAllReferralsInDb();
  });

  it('persists, updates, sorts, and deletes referral records in IndexedDB', async () => {
    const idLowNew = await addReferralToDb({
      nameOrId: 'Low New',
      ageValue: 20,
      ageUnit: 'months',
      ageMonths: 20,
      village: 'Rampur',
      createdAt: '2026-12-08T10:00:00.000Z',
      score: 0.2,
      risk: 'low',
      status: 'Pending',
      thumbnailDataUrl: 'data:image/jpeg;base64,abc',
      isMock: true,
    });

    const idHighOld = await addReferralToDb({
      nameOrId: 'High Old',
      ageValue: 14,
      ageUnit: 'months',
      ageMonths: 14,
      village: 'Sitapur',
      createdAt: '2026-12-08T08:00:00.000Z',
      score: 0.85,
      risk: 'higher',
      status: 'Pending',
      thumbnailDataUrl: '',
      isMock: true,
    });

    const idHighNew = await addReferralToDb({
      nameOrId: 'High New',
      ageValue: 24,
      ageUnit: 'months',
      ageMonths: 24,
      village: 'Alipur',
      createdAt: '2026-12-08T11:00:00.000Z',
      score: 0.9,
      risk: 'higher',
      status: 'Pending',
      thumbnailDataUrl: '',
      isMock: true,
    });

    await updateReferralStatusInDb(idHighOld, 'Referred');

    const rows = sortReferrals(await listReferralsFromDb(db));
    expect(rows.map((r) => r.nameOrId)).toEqual(['High New', 'High Old', 'Low New']);
    expect(rows[1].status).toBe('Referred');

    await deleteReferralFromDb(idLowNew);
    const remaining = await listReferralsFromDb();
    expect(remaining).toHaveLength(2);
    expect(remaining.some((r) => r.id === idHighNew)).toBe(true);
  });

  it('produces UTF-8 BOM CSV with formula escaping and Hindi preservation', () => {
    const sample: ReferralRecord[] = [
      {
        id: 1,
        nameOrId: '=CMD("calc")',
        ageValue: 18,
        ageUnit: 'months',
        ageMonths: 18,
        village: 'रामपुर, उत्तर प्रदेश',
        createdAt: '2026-12-08T10:00:00.000Z',
        score: 0.8,
        risk: 'higher',
        status: 'Pending',
        thumbnailDataUrl: '',
        isMock: true,
      },
    ];

    const csv = buildReferralsCsv(sample);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain("'=CMD(\"\"calc\"\")");
    expect(csv).toContain('"रामपुर, उत्तर प्रदेश"');
    expect(escapeCsvCell('+1+2')).toBe("'+1+2");
    expect(escapeCsvCell('-sum')).toBe("'-sum");
    expect(escapeCsvCell('@hack')).toBe("'@hack");
  });

  it('filters records in Referral List and History, and clears via Settings confirmation', async () => {
    await addReferralToDb({
      nameOrId: 'Patient High Risk',
      ageValue: 18,
      ageUnit: 'months',
      ageMonths: 18,
      village: 'Rampur',
      createdAt: '2026-12-08T10:00:00.000Z',
      score: 0.82,
      risk: 'higher',
      status: 'Pending',
      thumbnailDataUrl: '',
      isMock: true,
    });
    await addReferralToDb({
      nameOrId: 'Patient Low Risk',
      ageValue: 30,
      ageUnit: 'months',
      ageMonths: 30,
      village: 'Sitapur',
      createdAt: '2026-12-08T12:00:00.000Z',
      score: 0.21,
      risk: 'low',
      status: 'Tested',
      thumbnailDataUrl: '',
      isMock: true,
    });

    const { unmount } = render(
      <AppProvider>
        <MemoryRouter initialEntries={['/history']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Patient High Risk')).toBeInTheDocument();
      expect(screen.getByText('Patient Low Risk')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /^Low Risk$/i }));
    expect(screen.queryByText('Patient High Risk')).not.toBeInTheDocument();
    expect(screen.getByText('Patient Low Risk')).toBeInTheDocument();
    unmount();

    render(
      <AppProvider>
        <MemoryRouter initialEntries={['/settings']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProvider>,
    );

    const clearBtn = await screen.findByRole('button', {
      name: /Clear all saved records/i,
    });
    await waitFor(() => expect(clearBtn).not.toBeDisabled());
    fireEvent.click(clearBtn);

    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: /Delete All/i }));

    await waitFor(async () => {
      const rows = await listReferralsFromDb();
      expect(rows).toHaveLength(0);
    });
  });
});
