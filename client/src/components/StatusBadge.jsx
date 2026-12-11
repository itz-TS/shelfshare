import { daysUntil } from '../utils/format';

export default function StatusBadge({ status, dueDate }) {
  if (status === 'available') return <span className="badge badge-green">Available</span>;
  if (dueDate && daysUntil(dueDate) < 0) return <span className="badge badge-red">Overdue</span>;
  return <span className="badge badge-amber">Borrowed</span>;
}
