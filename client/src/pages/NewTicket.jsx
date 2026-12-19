import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Info, ClipboardList } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { CATEGORIES, PRIORITIES } from '../lib/constants';
import { ErrorNotice } from '../components/UI';
export default function NewTicket() {
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    priority: 'Medium',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const nav = useNavigate();
  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { ticket } = await api('/tickets', { method: 'POST', body: form });
      nav('/tickets/' + ticket._id, { state: { notice: 'Ticket created successfully.' } });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Link className="back-link" to="/tickets">
        <ArrowLeft size={16} /> Back to tickets
      </Link>
      <div className="page-heading">
        <div>
          <h1>Create a ticket</h1>
          <p>Tell the support team what happened and how urgent it is.</p>
        </div>
      </div>
      <div className="form-layout">
        <section className="panel form-panel">
          <div className="panel-heading">
            <div>
              <h2>Incident details</h2>
              <p>All fields are required.</p>
            </div>
          </div>
          <form className="ticket-form" onSubmit={submit}>
            <ErrorNotice message={error} />
            <label>
              Ticket title
              <input
                aria-label="Ticket title"
                name="title"
                placeholder="e.g. Unable to connect to company VPN"
                value={form.title}
                onChange={change}
                required
                minLength={5}
                maxLength={120}
              />
              <small>{form.title.length}/120 characters</small>
            </label>
            <div className="form-grid">
              <label>
                Category
                <select
                  aria-label="Category"
                  name="category"
                  value={form.category}
                  onChange={change}
                  required
                >
                  <option value="" disabled>
                    Select category
                  </option>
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
                  {PRIORITIES.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Description
              <textarea
                aria-label="Description"
                name="description"
                placeholder="Describe the issue, its impact, and any steps you already tried."
                value={form.description}
                onChange={change}
                rows={7}
                minLength={10}
                maxLength={3000}
                required
              />
              <small>{form.description.length}/3000 characters</small>
            </label>
            <div className="form-actions">
              <Link className="button ghost" to="/tickets">
                Cancel
              </Link>
              <button type="submit" className="button primary" disabled={busy}>
                {busy ? 'Creating…' : 'Create ticket'}
                <ArrowRight size={18} />
              </button>
            </div>
          </form>
        </section>
        <aside className="panel help-panel">
          <div className="metric-icon teal">
            <ClipboardList size={21} />
          </div>
          <h2>Make it actionable</h2>
          <p>A little context helps the support team resolve your issue faster.</p>
          <ul>
            <li>Use a clear, specific title.</li>
            <li>Include affected systems and error messages.</li>
            <li>Choose priority based on impact, not just urgency.</li>
            <li>Never include passwords, tokens, or private keys.</li>
          </ul>
          <div className="inline-info">
            <Info size={19} />
            <span>
              New tickets start as <b>Open</b>. An administrator will review and assign them.
            </span>
          </div>
        </aside>
      </div>
    </>
  );
}
