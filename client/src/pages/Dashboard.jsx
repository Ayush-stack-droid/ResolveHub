import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Plus,
  Ticket,
  Clock3,
  CircleCheck,
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  RefreshCw,
} from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { statusColor, STATUSES, PRIORITIES } from '../lib/constants';
import { ErrorNotice, Loading, Priority } from '../components/UI';
import TicketTable from '../components/TicketTable';
export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    setError('');
    api('/tickets/stats', { signal: ctrl.signal })
      .then(setData)
      .catch((e) => {
        if (e.name !== 'AbortError') setError(errorMessage(e));
      });
    return () => ctrl.abort();
  }, [revision]);
  const suffix = user.role === 'admin' ? 'across your workspace' : 'you have reported';
  const date = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
  const stats = data && [
    {
      label: 'Total tickets',
      value: data.total,
      icon: Ticket,
      color: 'teal',
      sub: 'All incident reports',
      link: '/tickets',
    },
    {
      label: 'Open tickets',
      value: data.status.Open,
      icon: AlertTriangle,
      color: 'amber',
      sub: 'Awaiting initial action',
      link: '/tickets?status=Open',
    },
    {
      label: 'In progress',
      value: data.status['In Progress'],
      icon: Clock3,
      color: 'blue',
      sub: 'Currently being handled',
      link: '/tickets?status=In+Progress',
    },
    {
      label: 'Resolved & closed',
      value: data.status.Resolved + data.status.Closed,
      icon: CircleCheck,
      color: 'green',
      sub: 'Completed incidents',
      link: '/tickets?completion=1',
    },
  ];
  let cursor = 0;
  const gradient = data?.total
    ? STATUSES.map((s) => {
        const from = cursor;
        cursor += (data.status[s] / data.total) * 100;
        return statusColor[s] + ' ' + from + '% ' + cursor + '%';
      }).join(',')
    : '#e9efee 0% 100%';
  const resolved = data?.total
    ? Math.round((100 * (data.status.Resolved + data.status.Closed)) / data.total)
    : 0;
  return (
    <>
      <div className="page-heading dashboard-heading">
        <div>
          <div className="date-label">
            <CalendarDays size={15} />
            {date}
          </div>
          <h1>Good to see you, {user.name.split(' ')[0]}.</h1>
          <p>Here’s what’s happening with tickets {suffix}.</p>
        </div>
        <Link className="button primary" to="/tickets/new">
          <Plus size={19} /> New ticket
        </Link>
      </div>
      <ErrorNotice message={error} />
      {error && (
        <button className="button ghost" onClick={() => setRevision((r) => r + 1)}>
          <RefreshCw size={16} /> Retry
        </button>
      )}
      {!data ? (
        !error && <Loading />
      ) : (
        <>
          <div className="stats-grid">
            {stats.map(({ label, value, icon: Icon, color, sub, link }) => (
              <Link to={link} className="stat-card" key={label}>
                <div className="stat-top">
                  <span className={'metric-icon ' + color}>
                    <Icon size={20} />
                  </span>
                  <ArrowUpRight size={17} className="muted" />
                </div>
                <div className="metric-label">{label}</div>
                <div className="metric-value">{value}</div>
                <div className="metric-sub">{sub}</div>
              </Link>
            ))}
          </div>
          <div className="analytics-grid">
            <section className="panel breakdown">
              <div className="panel-heading">
                <div>
                  <h2>Ticket status</h2>
                  <p>Distribution of all tickets</p>
                </div>
                <span className="panel-tag">All time</span>
              </div>
              <div className="donut-content">
                <div
                  className="donut"
                  role="img"
                  aria-label={STATUSES.map((s) => s + ': ' + data.status[s]).join(', ')}
                  style={{ background: 'conic-gradient(' + gradient + ')' }}
                >
                  <div className="donut-hole">
                    <strong>{data.total}</strong>
                    <span>Total tickets</span>
                  </div>
                </div>
                <div className="legend">
                  {STATUSES.map((s) => (
                    <Link key={s} to={'/tickets?status=' + encodeURIComponent(s)}>
                      <span className="legend-dot" style={{ background: statusColor[s] }} />
                      <span>{s}</span>
                      <strong>{data.status[s]}</strong>
                      <small>
                        {data.total ? Math.round((data.status[s] / data.total) * 100) : 0}%
                      </small>
                    </Link>
                  ))}
                </div>
              </div>
              <div className="resolution-strip">
                <span>
                  <CircleCheck size={16} /> Completion rate
                </span>
                <div className="completion-track">
                  <i style={{ width: resolved + '%' }} />
                </div>
                <b>{resolved}%</b>
              </div>
            </section>
            <section className="panel priority-panel">
              <div className="panel-heading">
                <div>
                  <h2>By priority</h2>
                  <p>Incident severity breakdown</p>
                </div>
                <span className="panel-tag">All time</span>
              </div>
              <div className="bar-list">
                {[...PRIORITIES].reverse().map((p) => (
                  <Link to={'/tickets?priority=' + p} key={p}>
                    <div>
                      <Priority value={p} />
                      <strong>{data.priority[p]}</strong>
                    </div>
                    <div className={'bar-track bar-' + p.toLowerCase()}>
                      <i
                        style={{
                          width: (data.total ? (data.priority[p] / data.total) * 100 : 0) + '%',
                        }}
                      />
                    </div>
                  </Link>
                ))}
              </div>
              <div className="priority-note">
                <AlertTriangle size={16} />
                <span>
                  {data.priority.Critical} critical{' '}
                  {data.priority.Critical === 1 ? 'ticket' : 'tickets'} across all statuses
                </span>
              </div>
            </section>
          </div>
          <section className="panel recent-panel">
            <div className="panel-heading">
              <div>
                <h2>Recent tickets</h2>
                <p>Latest updates from your workspace</p>
              </div>
              <Link className="button ghost small" to="/tickets">
                View all tickets <ArrowRight size={16} />
              </Link>
            </div>
            <TicketTable
              tickets={data.recent}
              compact
              emptyTitle="Your workspace is ready"
              emptyText="Create your first ticket to start tracking issues."
            />
          </section>
        </>
      )}
    </>
  );
}
