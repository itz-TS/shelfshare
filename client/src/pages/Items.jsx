import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import ItemCard from '../components/ItemCard';
import Alert from '../components/Alert';
import { useDebounce } from '../utils/useDebounce';
import { CATEGORIES } from '../utils/constants';
import { capitalize } from '../utils/format';

export default function Items() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const debounced = useDebounce(search, 300);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const category = params.get('category') || '';
  const status = params.get('status') || '';
  const mine = params.get('mine') || '';
  const page = Number(params.get('page')) || 1;

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  };

  // keep the search box in the URL, but only after the user pauses typing
  useEffect(() => {
    if ((params.get('search') || '') !== debounced) updateParam('search', debounced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  useEffect(() => {
    let cancelled = false;
    setError('');
    api
      .listItems({ search: params.get('search'), category, status, mine, page })
      .then((res) => !cancelled && setData(res))
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [params, category, status, mine, page]);

  return (
    <section>
      <h1>Browse items</h1>
      <div className="filters">
        <input
          type="search"
          placeholder="Search title or description…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search items"
        />
        <select value={category} onChange={(e) => updateParam('category', e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{capitalize(c)}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => updateParam('status', e.target.value)} aria-label="Status">
          <option value="">Any status</option>
          <option value="available">Available</option>
          <option value="borrowed">Borrowed</option>
        </select>
        <label className="checkbox">
          <input type="checkbox" checked={mine === 'true'} onChange={(e) => updateParam('mine', e.target.checked ? 'true' : '')} />
          Only mine
        </label>
      </div>

      <Alert>{error}</Alert>
      {!data && !error && <p className="muted">Loading…</p>}
      {data && data.items.length === 0 && <p className="muted">No items match these filters.</p>}

      {data && data.items.length > 0 && (
        <>
          <div className="grid">
            {data.items.map((item) => (
              <ItemCard key={item._id} item={item} />
            ))}
          </div>
          {data.pages > 1 && (
            <div className="pagination">
              <button className="btn" disabled={page <= 1} onClick={() => updateParam('page', String(page - 1))}>
                ← Prev
              </button>
              <span className="muted">Page {page} of {data.pages}</span>
              <button className="btn" disabled={page >= data.pages} onClick={() => updateParam('page', String(page + 1))}>
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
