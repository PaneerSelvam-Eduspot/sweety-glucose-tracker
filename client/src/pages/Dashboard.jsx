import { useEffect, useState } from 'react';
import api, { getErrors } from '../api';
import { todayString } from '../constants';
import ReadingForm from '../components/ReadingForm';
import ReadingList from '../components/ReadingList';
import ReportCard from '../components/ReportCard';

export default function Dashboard() {
  const [date, setDate] = useState(todayString());
  const [report, setReport] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let ignore = false;
    setError('');
    api
      .get('/reports', { params: { date } })
      .then(({ data }) => {
        if (!ignore) setReport(data);
      })
      .catch((err) => {
        if (!ignore) setError(getErrors(err).message);
      });
    return () => {
      ignore = true;
    };
  }, [date, version]);

  function refresh() {
    setVersion((v) => v + 1);
  }

  function handleSaved() {
    setEditing(null);
    refresh();
  }

  function handleDateChange(e) {
    if (e.target.value) setDate(e.target.value);
  }

  return (
    <div>
      <div className="card">
        <label>
          Viewing date
          <input type="date" max={todayString()} value={date} onChange={handleDateChange} />
        </label>
      </div>

      <ReadingForm
        key={`${editing?.id ?? 'new'}-${date}`}
        reading={editing}
        defaultDate={date}
        onSaved={handleSaved}
        onCancel={editing ? () => setEditing(null) : undefined}
      />

      {error && <p className="error banner">{error}</p>}
      {!report && !error && <p className="muted">Loading reports...</p>}

      {report && (
        <>
          <ReportCard title="Daily report" report={report.daily}>
            <ReadingList
              readings={report.daily.readings}
              onEdit={(r) => setEditing({ ...r, reading_date: date })}
              onChanged={refresh}
            />
          </ReportCard>
          <ReportCard title="Month to date" report={report.monthToDate} />
          <ReportCard title="Previous month" report={report.previousMonth} />
        </>
      )}
    </div>
  );
}