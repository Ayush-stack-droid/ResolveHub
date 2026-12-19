import { useEffect, useState } from 'react';
import { Link, useSearchParams, useLocation } from 'react-router-dom';
import { Filter, Search, Plus, SlidersHorizontal, RefreshCw, X } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { STATUSES, PRIORITIES, CATEGORIES } from '../lib/constants';
import { ErrorNotice, Loading } from '../components/UI';
import TicketTable from '../components/TicketTable';
export default function Tickets() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const queue = useLocation().pathname === '/queue';
  const [draft, setDraft] = useState(params.get('search') || '');
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const key = params.toString();
  useEffect(() => {
    setDraft(params.get('search') || '');
  }, [key]);
  useEffect(() => {
    const ctrl = new AbortController();
    setBusy(true);
    setError('');
    const search = new URLSearchParams(params);
    if (queue) search.set('assigned', 'me');
    api('/tickets?' + search, { signal: ctrl.signal })
      .then(setData)
      .catch((e) => {
        if (e.name !== 'AbortError') setError(errorMessage(e));
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setBusy(false);
      });
    return () => ctrl.abort();
  }, [key, queue, revision]);
  function change(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== 'page') next.delete('page');
    if (name === 'status') next.delete('completion');
    setParams(next);
  }
  function filterStatus(value) {
    const next = new URLSearchParams(params);
    next.delete('page');
    next.delete('status');
    next.delete('completion');
    if (value === 'completed') next.set('completion', '1');
    else if (value) next.set('status', value);
    setParams(next);
  }
  const filterValue = params.get('completion') ? 'completed' : params.get('status') || '';
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{queue ? 'My queue' : user.role === 'admin' ? 'All tickets' : 'My tickets'}</h1>
          <p>
            {queue
              ? 'Incidents assigned to you.'
              : 'Create, track and manage support incidents in one place.'}
          </p>
        </div>
        <Link className="button primary" to="/tickets/new">
          <Plus size={19} /> New ticket
        </Link>
      </div>
      <section className="panel tickets-panel">
        <div className="tabs" role="tablist" aria-label="Ticket status">
          {[['', 'All tickets'], ...STATUSES.map((s) => [s, s]), ['completed', 'Completed']].map(
            ([value, label]) => (
              <button
                key={label}
                role="tab"
                aria-selected={filterValue === value}
                className={filterValue === value ? 'selected' : ''}
                onClick={() => filterStatus(value)}
              >
                {label}
              </button>
            ),
          )}
        </div>
        <div className="filter-row">
          <form
            className="search-form"
            onSubmit={(e) => {
              e.preventDefault();
              change('search', draft.trim());
            }}
          >
            <Search size={18} />
            <input
              aria-label="Search tickets"
              placeholder="Search by title or ticket ID…"
              value={draft}
              maxLength={100}
              onChange={(e) => setDraft(e.target.value)}
            />
            {draft && (
              <button
                type="button"
                className="icon-btn"
                aria-label="Clear search"
                onClick={() => {
                  setDraft('');
                  change('search', '');
                }}
              >
                <X size={16} />
              </button>
            )}
            <button type="submit" className="search-submit">
              Search
            </button>
          </form>
          <div className="filter-controls">
            <Filter size={17} />
            <select
              aria-label="Priority filter"
              value={params.get('priority') || ''}
              onChange={(e) => change('priority', e.target.value)}
            >
              <option value="">Any priority</option>
              {PRIORITIES.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <select
              aria-label="Category filter"
              value={params.get('category') || ''}
              onChange={(e) => change('category', e.target.value)}
            >
              <option value="">Any category</option>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <SlidersHorizontal size={16} />
            <select
              aria-label="Sort tickets"
              value={params.get('sort') || 'newest'}
              onChange={(e) => change('sort', e.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="updated">Recently updated</option>
            </select>
          </div>
        </div>
        <ErrorNotice message={error} />
        {error ? (
          <div className="retry">
            <button className="button ghost" onClick={() => setRevision((r) => r + 1)}>
              <RefreshCw size={16} /> Retry
            </button>
          </div>
        ) : busy ? (
          <Loading label="Loading tickets…" />
        ) : (
          data && (
            <TicketTable
              tickets={data.items}
              page={data.page}
              pages={data.pages}
              total={data.total}
              onPage={(p) => change('page', String(p))}
            />
          )
        )}
      </section>
    </>
  );
}
