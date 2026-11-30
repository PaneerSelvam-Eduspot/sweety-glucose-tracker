import { useState } from 'react';
import api, { getErrors } from '../api';
import { slotLabel } from '../constants';

export default function ReadingList({ readings, onEdit, onChanged }) {
  const [message, setMessage] = useState('');

  async function handleDelete(reading) {
    if (!window.confirm(`Delete the ${slotLabel(reading.slot)} reading (${reading.value} mg/dl)?`)) {
      return;
    }
    setMessage('');
    try {
      await api.delete(`/readings/${reading.id}`);
      onChanged();
    } catch (err) {
      setMessage(getErrors(err).message);
    }
  }

  if (readings.length === 0) {
    return <p className="empty">No readings on this date yet.</p>;
  }

  return (
    <div>
      {message && <p className="error banner">{message}</p>}
      <ul className="reading-list">
        {readings.map((r) => (
          <li key={r.id}>
            <span>{slotLabel(r.slot)}</span>
            <strong>{r.value} mg/dl</strong>
            <button type="button" className="secondary" onClick={() => onEdit(r)}>Edit</button>
            <button type="button" className="danger" onClick={() => handleDelete(r)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}