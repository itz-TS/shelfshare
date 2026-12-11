import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { capitalize, dueLabel } from '../utils/format';

export default function ItemCard({ item }) {
  const loan = item.currentLoan;
  return (
    <Link to={`/items/${item._id}`} className="card item-card">
      <div className="item-card-head">
        <span className="chip">{capitalize(item.category)}</span>
        <StatusBadge status={item.status} dueDate={loan?.dueDate} />
      </div>
      <h3>{item.title}</h3>
      {item.description && <p className="muted clamp">{item.description}</p>}
      <p className="item-card-foot muted">
        {item.owner?.name}
        {loan && ` · with ${loan.borrower?.name}, ${dueLabel(loan.dueDate)}`}
      </p>
    </Link>
  );
}
