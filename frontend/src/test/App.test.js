import { render, screen } from '@testing-library/react';
import Header from '../components/common/Header';
import { MemoryRouter } from 'react-router-dom';

test('shows the main navigation', () => {
  render(<Header />, { wrapper: MemoryRouter });
  expect(screen.getByText('Register')).toBeInTheDocument();
});
