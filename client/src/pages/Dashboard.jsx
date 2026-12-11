import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import { dueLabel } from '../utils/format';

function StatCard({ label, value, tone }) {
  return (
    <div className={`card stat ${tone ? `stat-${tone}` : ''}`}>
      <span className="stat-value">{value}</span>
      <span className="muted">{label}</span>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.stats().then(setStats).catch((err) => setError(err.message));
  }, []);

  if (error) return <Alert>{error}</Alert>;
  if (!stats) return <p className="muted">Loading dashboard…</p>;

  return (
    <section>
      <h1>Hi, {user.name.split(' ')[0]}</h1>
      <div className="stats-grid">
        <StatCard label="Items I own" value={stats.myItems} />
        <StatCard label="Lent out" value={stats.lentOut} />
        <StatCard label="I'm borrowing" value={stats.borrowing} />
        <StatCard label="Overdue" value={stats.overdue} tone={stats.overdue ? 'red' : undefined} />
      </div>

      <h2>Overdue</h2>
      {stats.overdueLoans.length === 0 ? (
        <p className="muted">Nothing overdue. Nice.</p>
      ) : (
        <ul className="list">
          {stats.overdueLoans.map((loan) => {
            const iBorrowed = loan.borrower._id === user._id;
            return (
              <li key={loan._id} className="card list-row">
                <div>
                  <Link to={`/items/${loan.item._id}`}>{loan.item.title}</Link>
                  <p className="muted">
                    {iBorrowed ? `You borrowed this from ${loan.owner.name}` : `${loan.borrower.name} has this`}
                  </p>
                </div>
                <span className="badge badge-red">{dueLabel(loan.dueDate)}</span>
              </li>
            );
          })}
        </ul>
      )}

      <div className="actions">
        <Link to="/items" className="btn btn-primary">Browse items</Link>
        <Link to="/items/new" className="btn">Add something to lend</Link>
      </div>
    </section>
  );
}
