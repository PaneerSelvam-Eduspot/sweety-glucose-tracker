import { useState } from 'react';
import api, { getErrors } from '../api';
import { SLOTS, todayString } from '../constants';

export default function ReadingForm({ reading, defaultDate, onSaved, onCancel }) {
  const [form, setForm] = useState({
    reading_date: reading?.reading_date ?? defaultDate ?? todayString(),
    slot: reading?.slot ?? 'morning',
    value: reading?.value ?? '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFieldErrors({});
    setMessage('');
    setLoading(true);
    try {
      if (reading) {
        await api.put(`/readings/${reading.id}`, form);
      } else {
        await api.post('/readings', form);
        setForm({ ...form, value: '' });
      }
      onSaved();
    } catch (err) {
      const errs = getErrors(err);
      setFieldErrors(errs.fields);
      setMessage(errs.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="card">
      <h2>{reading ? 'Edit reading' : 'Add reading'}</h2>
      {message && <p className="error banner">{message}</p>}

      <label>
        Date
        <input
          name="reading_date"
          type="date"
          max={todayString()}
          value={form.reading_date}
          onChange={handleChange}
        />
      </label>
      {fieldErrors.reading_date && <p className="error">{fieldErrors.reading_date}</p>}

      <label>
        Time slot
        <select name="slot" value={form.slot} onChange={handleChange}>
          {SLOTS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </label>
      {fieldErrors.slot && <p className="error">{fieldErrors.slot}</p>}

      <label>
        Glucose (mg/dl)
        <input name="value" type="number" value={form.value} onChange={handleChange} />
      </label>
      {fieldErrors.value && <p className="error">{fieldErrors.value}</p>}

      <button type="submit" disabled={loading}>
        {loading ? 'Saving...' : reading ? 'Save changes' : 'Add reading'}
      </button>
      {onCancel && (
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      )}
    </form>
  );
}