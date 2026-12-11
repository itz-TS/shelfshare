import { useState } from 'react';
import FormField from './FormField';
import { MAX_LOAN_DAYS } from '../utils/constants';
import { toInputDate } from '../utils/format';

const DAY = 86400000;

export default function BorrowForm({ onSubmit, disabled }) {
  const [dueDate, setDueDate] = useState(toInputDate(Date.now() + 7 * DAY));
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const min = toInputDate(Date.now() + DAY);
  const max = toInputDate(Date.now() + MAX_LOAN_DAYS * DAY);

  function handleSubmit(e) {
    e.preventDefault();
    if (!dueDate || dueDate < min || dueDate > max) {
      setError(`Pick a date between tomorrow and ${MAX_LOAN_DAYS} days from now`);
      return;
    }
    setError('');
    // end of the chosen day, so "due 12 Dec" means you have all of the 12th
    onSubmit({ dueDate: new Date(`${dueDate}T23:59:59`).toISOString(), note: note.trim() || undefined });
  }

  return (
    <form className="borrow-form" onSubmit={handleSubmit} noValidate>
      <h3>Borrow this</h3>
      <div className="row">
        <FormField label="Return by" name="dueDate" type="date" value={dueDate} min={min} max={max}
          onChange={(e) => setDueDate(e.target.value)} error={error} />
        <FormField label="Note for the owner (optional)" name="note" value={note} maxLength={300}
          onChange={(e) => setNote(e.target.value)} placeholder="e.g. need it for the weekend trip" />
      </div>
      <button className="btn btn-primary" disabled={disabled}>Borrow</button>
    </form>
  );
}
