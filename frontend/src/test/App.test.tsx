import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../hooks/useAuth';
import { ToastProvider } from '../hooks/useToast';
import { HomePage } from '../pages/public/HomePage';
import { ContactPage } from '../pages/public/ContactPage';
import { FloatingAiWidget } from '../components/FloatingAiWidget';

function renderWithProviders(ui: React.ReactElement) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe('British School AI Public UI Components', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/public/school-profile')) {
          return new Response(
            JSON.stringify({
              demo_mode: true,
              verified_knowledge_count: 3,
              school: {
                school_name: 'British Nursery & Primary School',
                directory_school_code: '1018',
                school_category: 'Nursery & Primary School',
                address:
                  '53/25 Chanthi Street, Edalakudy, Kottar, Nagercoil, Tamil Nadu, India - 629002',
                timezone: 'Asia/Kolkata',
                official_phone: null,
                official_phone_verified: false,
                official_email: null,
                official_email_verified: false,
                classes_config: [],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify({}), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }),
    );
  });

  it('renders HomePage hero heading, illustrative image label, and directory-reported location', async () => {
    renderWithProviders(<HomePage />);
    expect(
      screen.getByRole('heading', { name: /Building a Strong Foundation for Every Child/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Welcome to British Nursery & Primary School/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Discover a supportive learning environment for young learners/i),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Illustrative educational image').length).toBeGreaterThanOrEqual(1);
    expect(
      await screen.findByText(/53\/25 Chanthi Street, Edalakudy, Kottar, Nagercoil/i),
    ).toBeInTheDocument();
  });

  it('shows "To be confirmed" on ContactPage when official phone and email are unverified', async () => {
    renderWithProviders(<ContactPage />);
    const tbc = await screen.findAllByText('To be confirmed');
    expect(tbc.length).toBeGreaterThanOrEqual(2);
  });

  it('opens and closes FloatingAiWidget interactively', async () => {
    const user = userEvent.setup();
    renderWithProviders(<FloatingAiWidget />);
    const openBtn = screen.getByRole('button', { name: /Open AI Admissions Assistant/i });
    await user.click(openBtn);
    expect(screen.getByText('Admissions Desk Helper')).toBeInTheDocument();
    const closeBtn = screen.getByRole('button', { name: /Close AI assistant widget/i });
    await user.click(closeBtn);
    expect(
      screen.getByRole('button', { name: /Open AI Admissions Assistant/i }),
    ).toBeInTheDocument();
  });
});
