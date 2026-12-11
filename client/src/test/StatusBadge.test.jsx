import { render, screen } from '@testing-library/react';
import StatusBadge from '../components/StatusBadge';

describe('StatusBadge', () => {
  it('shows Available', () => {
    render(<StatusBadge status="available" />);
    expect(screen.getByText('Available')).toBeInTheDocument();
  });

  it('shows Borrowed when the due date is ahead', () => {
    render(<StatusBadge status="borrowed" dueDate={new Date(Date.now() + 86400000 * 2)} />);
    expect(screen.getByText('Borrowed')).toBeInTheDocument();
  });

  it('shows Overdue when the due date has passed', () => {
    render(<StatusBadge status="borrowed" dueDate={new Date(Date.now() - 86400000 * 2)} />);
    expect(screen.getByText('Overdue')).toBeInTheDocument();
  });
});
