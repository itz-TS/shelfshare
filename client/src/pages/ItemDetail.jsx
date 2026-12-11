import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import StatusBadge from '../components/StatusBadge';
import BorrowForm from '../components/BorrowForm';
import { capitalize, dueLabel, formatDate } from '../utils/format';

export default function ItemDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [{ item }, { loans }] = await Promise.all([api.getItem(id), api.itemHistory(id)]);
      setItem(item);
      setHistory(loans);
    } catch (err) {
      setError(err.message);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (error && !item) return <Alert>{error}</Alert>;
  if (!item) return <p className="muted">Loading…</p>;

  const loan = item.currentLoan;
  const isOwner = item.owner._id === user._id;
  const isBorrower = loan?.borrower?._id === user._id;

  async function run(action, successMsg) {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await action();
      setNotice(successMsg);
      await load();
    } catch (err) {
      setError(err.message);
      // someone else may have borrowed it meanwhile, so refresh either way
      if (err.status === 409) await load();
    } finally {
      setBusy(false);
    }
  }

  const handleBorrow = (body) => run(() => api.borrowItem(item._id, body), 'Borrowed! Remember to return it on time.');
  const handleReturn = () => run(() => api.returnLoan(loan._id), 'Marked as returned.');

  async function handleDelete() {
    if (!window.confirm(`Delete "${item.title}"? This also removes its loan history.`)) return;
    try {
      await api.deleteItem(item._id);
      navigate('/items?mine=true');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="narrow">
      <Link to="/items" className="muted">← Back to items</Link>
      <div className="card detail">
        <div className="item-card-head">
          <span className="chip">{capitalize(item.category)} · {item.condition}</span>
          <StatusBadge status={item.status} dueDate={loan?.dueDate} />
        </div>
        <h1>{item.title}</h1>
        {item.description && <p>{item.description}</p>}
        <p className="muted">Owned by {isOwner ? 'you' : item.owner.name} · added {formatDate(item.createdAt)}</p>

        <Alert>{error}</Alert>
        <Alert type="success">{notice}</Alert>

        {loan && (
          <div className="loan-box">
            <p>
              With <strong>{isBorrower ? 'you' : loan.borrower.name}</strong> since {formatDate(loan.borrowedAt)}.
              Due {formatDate(loan.dueDate)} ({dueLabel(loan.dueDate)}).
            </p>
            {loan.note && <p className="muted">“{loan.note}”</p>}
            {(isOwner || isBorrower) && (
              <button className="btn btn-primary" onClick={handleReturn} disabled={busy}>
                {isOwner ? 'Mark as returned' : 'I returned it'}
              </button>
            )}
          </div>
        )}

        {!loan && !isOwner && <BorrowForm onSubmit={handleBorrow} disabled={busy} />}

        {isOwner && (
          <div className="actions">
            <Link to={`/items/${item._id}/edit`} className="btn">Edit</Link>
            <button className="btn btn-danger" onClick={handleDelete} disabled={item.status === 'borrowed'}
              title={item.status === 'borrowed' ? 'Can’t delete while lent out' : undefined}>
              Delete
            </button>
          </div>
        )}
      </div>

      <h2>History</h2>
      {history.length === 0 ? (
        <p className="muted">Never borrowed yet.</p>
      ) : (
        <table className="table">
          <thead>
            <tr><th>Borrower</th><th>Borrowed</th><th>Due</th><th>Returned</th></tr>
          </thead>
          <tbody>
            {history.map((h) => (
              <tr key={h._id}>
                <td>{h.borrower?.name ?? 'Deleted user'}</td>
                <td>{formatDate(h.borrowedAt)}</td>
                <td>{formatDate(h.dueDate)}</td>
                <td>{h.returnedAt ? formatDate(h.returnedAt) : h.isOverdue ? <span className="badge badge-red">Overdue</span> : 'Out'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
