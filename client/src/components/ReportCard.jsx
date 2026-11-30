import { formatRange } from '../constants';

export default function ReportCard({ title, report, children }) {
  return (
    <div className="card">
      <h3>{title}</h3>
      <p className="muted">{formatRange(report.from, report.to)}</p>

      {report.count === 0 ? (
        <p className="empty">No readings for this period yet. Add one to see your report.</p>
      ) : (
        <div className="stats">
          <div><strong>{report.highest}</strong><span>Highest</span></div>
          <div><strong>{report.lowest}</strong><span>Lowest</span></div>
          <div><strong>{report.average}</strong><span>Average</span></div>
          <div><strong>{report.count}</strong><span>Readings</span></div>
        </div>
      )}

      {children}
    </div>
  );
}