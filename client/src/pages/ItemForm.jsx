import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import FormField from '../components/FormField';
import Alert from '../components/Alert';
import { CATEGORIES, CONDITIONS } from '../utils/constants';
import { capitalize } from '../utils/format';

const EMPTY = { title: '', description: '', category: 'book', condition: 'good' };

export default function ItemForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    api
      .getItem(id)
      .then(({ item }) =>
        setForm({ title: item.title, description: item.description, category: item.category, condition: item.condition })
      )
      .catch((err) => setFormError(err.message))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setFormError('');
    if (form.title.trim().length < 2) {
      setErrors({ title: 'Title must be at least 2 characters' });
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const { item } = isEdit ? await api.updateItem(id, form) : await api.createItem(form);
      navigate(`/items/${item._id}`);
    } catch (err) {
      setErrors(err.fieldErrors?.() || {});
      setFormError(err.message);
      setSaving(false);
    }
  }

  if (loading) return <p className="muted">Loading…</p>;

  return (
    <section className="narrow">
      <h1>{isEdit ? 'Edit item' : 'Add an item to lend'}</h1>
      <Alert>{formError}</Alert>
      <form className="card" onSubmit={onSubmit} noValidate>
        <FormField label="Title" name="title" value={form.title} onChange={onChange} error={errors.title} maxLength={100} />
        <FormField
          label="Description (optional)"
          name="description"
          as="textarea"
          rows={3}
          value={form.description}
          onChange={onChange}
          error={errors.description}
          maxLength={1000}
        />
        <div className="row">
          <FormField label="Category" name="category" as="select" value={form.category} onChange={onChange}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{capitalize(c)}</option>
            ))}
          </FormField>
          <FormField label="Condition" name="condition" as="select" value={form.condition} onChange={onChange}>
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>{capitalize(c)}</option>
            ))}
          </FormField>
        </div>
        <div className="actions">
          <button className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add item'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>Cancel</button>
        </div>
      </form>
    </section>
  );
}
