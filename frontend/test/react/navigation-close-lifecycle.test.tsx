import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import BaseLayout from '../../src/layouts/BaseLayout';
import { UIProvider, useUI } from '../../src/contexts/UIContext';

vi.mock('../../src/components/Navbar', () => ({ default: function NavigationProbe() {
  const { isNavigationOpen, setNavigationOpen, notify } = useUI();
  return <header>
    <button onClick={() => setNavigationOpen(!isNavigationOpen)} aria-expanded={isNavigationOpen}>Menu</button>
    <button onClick={() => notify('Unrelated notice')}>Notify</button>
    <Link to="/about/profile">Profile</Link>
    <Link to="/about/profile?section=one">Same page query</Link>
  </header>;
} }));
vi.mock('../../src/components/Footer', () => ({ default: () => null }));

const mount = () => render(<UIProvider><MemoryRouter><Routes>
  <Route element={<BaseLayout />}><Route path="*" element={<main>Page content</main>} /></Route>
</Routes></MemoryRouter></UIProvider>);

describe('navigation closure lifecycle', () => {
  it('keeps a user-opened menu open during unrelated UI updates', async () => {
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Notify' }));
    await screen.findByText('Unrelated notice');
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('closes on pathname navigation but preserves reopening and same-page query changes', async () => {
    mount();
    const menu = screen.getByRole('button', { name: 'Menu' });
    fireEvent.click(menu);
    fireEvent.click(screen.getByRole('link', { name: /^Profile$/ }));
    await waitFor(() => expect(menu).toHaveAttribute('aria-expanded', 'false'));
    fireEvent.click(menu);
    expect(menu).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(screen.getByRole('link', { name: 'Same page query' }));
    expect(menu).toHaveAttribute('aria-expanded', 'true');
  });
});
