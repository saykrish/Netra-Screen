import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../App';
import { AppProvider } from '../context/AppContext';

function renderAt(route: string) {
  return render(
    <AppProvider>
      <MemoryRouter initialEntries={[route]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProvider>,
  );
}

describe('Modern Healthcare Dashboard & Screens', () => {
  it('renders Dashboard with Start Screening, real KPIs (0 initial), Recent Activity empty state, and disclaimer', async () => {
    renderAt('/');
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /Start Screening/i }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/Total Screened/i)).toBeInTheDocument();
    expect(screen.getByText(/High-Risk Cases/i)).toBeInTheDocument();
    expect(screen.getByText(/Recent Activity/i)).toBeInTheDocument();
    expect(screen.getByText(/No screenings recorded yet/i)).toBeInTheDocument();
    expect(screen.getAllByText(/preliminary screening tool/i).length).toBeGreaterThan(0);
  });

  it('validates Patient Registration and warns outside 6-59 months', async () => {
    renderAt('/details');
    await waitFor(() => {
      expect(screen.getByLabelText(/Patient Name or ID/i)).toBeInTheDocument();
    });

    expect(screen.getByText('Registration')).toBeInTheDocument();
    expect(screen.getByText('Screening')).toBeInTheDocument();
    expect(screen.getByText('Results')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Open Camera/i }));
    expect(screen.getByText(/Please enter a name or ID/i)).toBeInTheDocument();
    expect(screen.getByText(/Please enter a valid age/i)).toBeInTheDocument();
    expect(screen.getByText(/Please confirm consent/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Patient Name or ID/i), {
      target: { value: 'Child-101' },
    });
    fireEvent.change(screen.getByLabelText(/^Age \*/i), { target: { value: '6' } });
    fireEvent.click(screen.getByRole('button', { name: 'Years' }));
    expect(
      screen.getByText(/Outside model age range \(6–59 months\)/i),
    ).toBeInTheDocument();
  });

  it('hides navigation bars on Capture screen', async () => {
    renderAt('/capture');
    await waitFor(() => {
      expect(screen.getByText(/Patient registration required/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole('navigation', { name: /Primary navigation/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: /Sidebar navigation/i })).not.toBeInTheDocument();
  });

  it('switches language in Settings and header', async () => {
    renderAt('/settings');
    await waitFor(() => {
      expect(screen.getByText(/Settings & Info/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /हिन्दी \(Hindi\)/i }));
    expect(screen.getByText(/सेटिंग्स और जानकारी/i)).toBeInTheDocument();
    expect(screen.getByText(/सभी फ़ोटो और रिकॉर्ड इसी डिवाइस पर सुरक्षित रहते हैं/i)).toBeInTheDocument();
  });
});
