import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MessageSquare,
  History,
  Send,
  Edit3,
  Trash2,
  X,
  Save,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { PRIORITIES, CATEGORIES, TRANSITIONS, dateTime } from '../lib/constants';
import { Avatar, Status, Priority, ErrorNotice, SuccessNotice, Loading } from '../components/UI';
export default function TicketDetail() {
  const { id } = useParams(),
    nav = useNavigate(),
    loc = useLocation(),
    { user } = useAuth();
  const admin = user.role === 'admin';
  const [ticket, setTicket] = useState(null),
    [team, setTeam] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(loc.state?.notice || ''),
    [busy, setBusy] = useState(false),
    [edit, setEdit] = useState(false),
    [form, setForm] = useState({}),
    [comment, setComment] = useState(''),
    [revision, setRevision] = useState(0),
    [confirm, setConfirm] = useState(false);
  const canEdit = !!ticket && (admin || ticket.status === 'Open');
  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setError('');
    setTicket(null);
    setEdit(false);
    setConfirm(false);
    setNotice(loc.state?.notice || '');
    Promise.all([
      api('/tickets/' + id, { signal: ctrl.signal }),
      admin ? api('/auth/team', { signal: ctrl.signal }) : Promise.resolve({ users: [] }),
    ])
      .then(([a, b]) => {
        setTicket(a.ticket);
        setTeam(b.users);
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setError(errorMessage(e));
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [id, admin, revision]);
  function startEdit() {
    setForm({
      title: ticket.title,
      description: ticket.description,
      category: ticket.category,
      priority: ticket.priority,
      ...(admin ? { status: ticket.status, assignee: ticket.assignee?._id || '' } : {}),
    });
    setEdit(true);
    setError('');
  }
  function change(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }
  async function mutate(operation, message) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await operation();
      if (result?.ticket) setTicket(result.ticket);
      setNotice(message);
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function save(e) {
    e.preventDefault();
    const changes = { ...form };
    if (admin) changes.assignee = changes.assignee || null;
    if (
      await mutate(
        () => api('/tickets/' + id, { method: 'PATCH', body: changes }),
        'Ticket updated successfully.',
      )
    )
      setEdit(false);
  }
  async function post(e) {
    e.preventDefault();
    if (
      await mutate(
        () => api('/tickets/' + id + '/comments', { method: 'POST', body: { body: comment } }),
        'Comment added.',
      )
    )
      setComment('');
  }
  async function remove() {
    if (await mutate(() => api('/tickets/' + id, { method: 'DELETE' }), 'Ticket deleted.'))
      nav('/tickets');
  }
  if (loading) return <Loading label="Loading ticket…" />;
  if (!ticket)
    return (
      <>
        <Link className="back-link" to="/tickets">
          <ArrowLeft size={16} /> Back to tickets
        </Link>
        <ErrorNotice message={error} />
        <button className="button ghost" onClick={() => setRevision((r) => r + 1)}>
          <RefreshCw size={16} /> Retry
        </button>
      </>
    );
  return (
    <>
      <Link className="back-link" to="/tickets">
        <ArrowLeft size={16} /> Back to tickets
      </Link>
      <div className="page-heading">
        <div>
          <div className="detail-code">
            {ticket.code} <Status value={ticket.status} />
          </div>
          <h1>{ticket.title}</h1>
          <p>
            Reported by {ticket.createdBy?.name || 'Unknown'} · {dateTime(ticket.createdAt)}
          </p>
        </div>
        {canEdit && (
          <div className="heading-actions">
            <button
              disabled={busy}
              className="button ghost"
              onClick={edit ? () => setEdit(false) : startEdit}
            >
              {edit ? <X size={17} /> : <Edit3 size={17} />} {edit ? 'Cancel edit' : 'Edit ticket'}
            </button>
            <button
              disabled={busy}
              className="button danger-outline"
              onClick={() => setConfirm((v) => !v)}
            >
              <Trash2 size={17} /> Delete
            </button>
          </div>
        )}
      </div>
      <ErrorNotice message={error} />
      <SuccessNotice message={notice} />
      {confirm && (
        <div className="delete-confirm" role="alert">
          <AlertTriangle size={23} />
          <div>
            <b>Delete this ticket permanently?</b>
            <p>Its comments and history will also be removed. This cannot be undone.</p>
          </div>
          <button className="button ghost" onClick={() => setConfirm(false)} disabled={busy}>
            Cancel
          </button>
          <button className="button danger" onClick={remove} disabled={busy}>
            {busy ? 'Deleting…' : 'Delete ticket'}
          </button>
        </div>
      )}
      <div className="detail-layout">
        <div className="detail-main">
          <section className="panel form-panel">
            <div className="panel-heading">
              <h2>{edit ? 'Edit incident' : 'Description'}</h2>
              {!edit && <Priority value={ticket.priority} />}
            </div>
            {edit ? (
              <form className="ticket-form" onSubmit={save}>
                <label>
                  Title
                  <input
                    aria-label="Ticket title"
                    name="title"
                    value={form.title}
                    onChange={change}
                    required
                    minLength={5}
                    maxLength={120}
                  />
                </label>
                <label>
                  Description
                  <textarea
                    aria-label="Description"
                    name="description"
                    value={form.description}
                    onChange={change}
                    required
                    minLength={10}
                    maxLength={3000}
                    rows={6}
                  />
                </label>
                <div className="form-grid">
                  <label>
                    Category
                    <select
                      aria-label="Category"
                      name="category"
                      value={form.category}
                      onChange={change}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Priority
                    <select
                      aria-label="Priority"
                      name="priority"
                      value={form.priority}
                      onChange={change}
                    >
                      {PRIORITIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                </div>
                {admin && (
                  <div className="form-grid">
                    <label>
                      Status
                      <select
                        aria-label="Status"
                        name="status"
                        value={form.status}
                        onChange={change}
                      >
                        {[ticket.status, ...TRANSITIONS[ticket.status]].map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Assignee
                      <select
                        aria-label="Assignee"
                        name="assignee"
                        value={form.assignee}
                        onChange={change}
                      >
                        <option value="">Unassigned</option>
                        {team.map((u) => (
                          <option value={u._id} key={u._id}>
                            {u.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
                <div className="form-actions">
                  <button type="button" className="button ghost" onClick={() => setEdit(false)}>
                    Cancel
                  </button>
                  <button className="button primary" disabled={busy}>
                    <Save size={17} />
                    {busy ? 'Saving…' : 'Save changes'}
                  </button>
                </div>
              </form>
            ) : (
              <p className="description-text">{ticket.description}</p>
            )}
          </section>
          <section className="panel comments-panel">
            <div className="panel-heading">
              <div>
                <h2>
                  <MessageSquare size={19} /> Comments{' '}
                  <span className="counter">{ticket.comments.length}</span>
                </h2>
                <p>Updates and discussion about this incident</p>
              </div>
            </div>
            <div className="comments-list">
              {!ticket.comments.length && (
                <p className="muted">No comments yet. Add an update to start the conversation.</p>
              )}
              {ticket.comments.map((c) => (
                <div className="comment" key={c._id}>
                  <Avatar name={c.author?.name} />
                  <div>
                    <b>{c.author?.name || 'Unknown user'}</b>
                    <small>{dateTime(c.at)}</small>
                    <p>{c.body}</p>
                  </div>
                </div>
              ))}
            </div>
            {ticket.status !== 'Closed' ? (
              <form className="comment-form" onSubmit={post}>
                <label className="sr-only" htmlFor="comment">
                  Comment
                </label>
                <textarea
                  id="comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Write a comment…"
                  required
                  maxLength={2000}
                  rows={3}
                />
                <button className="button primary" disabled={busy || !comment.trim()}>
                  <Send size={16} /> Post comment
                </button>
              </form>
            ) : (
              <div className="inline-info">Comments are disabled while this ticket is closed.</div>
            )}
          </section>
        </div>
        <aside className="detail-side">
          <section className="panel detail-info">
            <div className="panel-heading">
              <h2>Ticket details</h2>
            </div>
            <dl>
              <div>
                <dt>Status</dt>
                <dd>
                  <Status value={ticket.status} />
                </dd>
              </div>
              <div>
                <dt>Priority</dt>
                <dd>
                  <Priority value={ticket.priority} />
                </dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{ticket.category}</dd>
              </div>
              <div>
                <dt>Reported by</dt>
                <dd>
                  <Avatar name={ticket.createdBy?.name} size="tiny" />
                  {ticket.createdBy?.name || 'Unknown'}
                </dd>
              </div>
              <div>
                <dt>Assigned to</dt>
                <dd>
                  {ticket.assignee ? (
                    <>
                      <Avatar name={ticket.assignee.name} size="tiny" />
                      {ticket.assignee.name}
                    </>
                  ) : (
                    'Unassigned'
                  )}
                </dd>
              </div>
              <div>
                <dt>Last updated</dt>
                <dd>{dateTime(ticket.updatedAt)}</dd>
              </div>
            </dl>
          </section>
          <section className="panel history-panel">
            <div className="panel-heading">
              <h2>
                <History size={18} /> Activity
              </h2>
            </div>
            <div className="timeline">
              {[...ticket.activity].reverse().map((a, i) => (
                <div key={i}>
                  <i />
                  <div>
                    <b>{a.action}</b>
                    <p>
                      {a.actor?.name || 'Unknown'} · {dateTime(a.at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
