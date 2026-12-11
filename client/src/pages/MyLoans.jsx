import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import Alert from '../components/Alert';
import { dueLabel, formatDate } from '../utils/format';

const TABS = [
  { role: 'borrower', label: "I'm borrowing" },
  { role: 'owner', label: "I've lent out" },
];

export default function MyLoans() {
  const [role, setRole] = useState('borrower');
  const [showReturned, setShowReturned] = useState(false);
  const [loans, setLoans] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setLoans(null);
    setError('');
    api
      .listLoans({ role, active: showReturned ? undefined : 'true' })
      .then(({ loans }) => setLoans(loans))
      .catch((err) => setError(err.message));
  }, [role, showReturned, reloadKey]);

  async function markReturned(loanId) {
    try {
      await api.returnLoan(loanId);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h1>My loans</h1>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.role} role="tab" aria-selected={role === t.role}
            className={`tab ${role === t.role ? 'active' : ''}`} onClick={() => setRole(t.role)}>
            {t.label}
          </button>
        ))}
        <label className="checkbox push-right">
          <input type="checkbox" checked={showReturned} onChange={(e) => setShowReturned(e.target.checked)} />
          Include returned
        </label>
      </div>

      <Alert>{error}</Alert>
      {!loans && !error && <p className="muted">Loading…</p>}
      {loans?.length === 0 && <p className="muted">Nothing here.</p>}

      <ul className="list">
        {loans?.map((loan) => (
          <li key={loan._id} className="card list-row">
            <div>
              {loan.item ? <Link to={`/items/${loan.item._id}`}>{loan.item.title}</Link> : <em>Deleted item</em>}
              <p className="muted">
                {role === 'borrower' ? `from ${loan.owner?.name}` : `to ${loan.borrower?.name}`} · borrowed{' '}
                {formatDate(loan.borrowedAt)}
              </p>
            </div>
            {loan.returnedAt ? (
              <span className="badge">Returned {formatDate(loan.returnedAt)}</span>
            ) : (
              <div className="list-row-actions">
                <span className={`badge ${loan.isOverdue ? 'badge-red' : 'badge-amber'}`}>{dueLabel(loan.dueDate)}</span>
                <button className="btn btn-sm" onClick={() => markReturned(loan._id)}>Mark returned</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
