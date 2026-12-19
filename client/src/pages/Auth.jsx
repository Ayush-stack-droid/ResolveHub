import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
  Ticket,
  Gauge,
  CheckCircle2,
  Headset,
  ArrowUpRight,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { errorMessage } from '../lib/api';
import { Brand, ErrorNotice, Loading } from '../components/UI';
export default function Auth({ register = false }) {
  const { user, loading, authenticate } = useAuth();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  function field(e) {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
  }
  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await authenticate(
        register ? 'register' : 'login',
        register ? values : { email: values.email, password: values.password },
      );
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  if (loading) return <Loading label="Checking session…" />;
  if (user) return <Navigate to="/" replace />;
  return (
    <div className="auth-shell">
      <div className="auth-main">
        <Brand />
        <div className="auth-form-wrap">
          <div className="auth-icon">
            <Headset size={24} />
          </div>
          <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
          <p>
            {register
              ? 'Start reporting and tracking support incidents.'
              : 'Sign in to your incident management workspace.'}
          </p>
          <ErrorNotice message={error} />
          <form onSubmit={submit} className="auth-form">
            {register && (
              <label>
                Full name
                <input
                  autoComplete="name"
                  name="name"
                  value={values.name}
                  onChange={field}
                  minLength={2}
                  maxLength={60}
                  required
                  placeholder="Ayush Sharma"
                />
              </label>
            )}
            <label>
              Email address
              <input
                autoComplete="email"
                type="email"
                name="email"
                value={values.email}
                onChange={field}
                maxLength={254}
                placeholder="you@example.com"
                required
              />
            </label>
            <label>
              Password
              <span className="password-field">
                <input
                  autoComplete={register ? 'new-password' : 'current-password'}
                  name="password"
                  value={values.password}
                  onChange={field}
                  type={show ? 'text' : 'password'}
                  minLength={register ? 8 : 1}
                  maxLength={72}
                  placeholder={register ? 'At least 8 characters' : 'Enter your password'}
                  required
                />
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setShow(!show)}
                  aria-label={show ? 'Hide password' : 'Show password'}
                >
                  {show ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </span>
            </label>
            <button className="button primary auth-submit" disabled={busy} type="submit">
              {busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
              <ArrowRight size={18} />
            </button>
          </form>
          <div className="auth-switch">
            {register ? 'Already registered?' : 'New to ResolveHub?'}{' '}
            <Link to={register ? '/login' : '/register'}>
              {register ? 'Sign in' : 'Create account'}
            </Link>
          </div>
        </div>
        <div className="auth-footer">
          <ShieldCheck size={16} /> Your workspace access is protected.
        </div>
      </div>
      <aside className="auth-side">
        <div className="auth-side-inner">
          <div className="auth-side-symbol">
            <Ticket size={31} />
          </div>
          <h2>
            Every incident.
            <br />
            <em>Under control.</em>
          </h2>
          <p>
            A single workspace to report issues, prioritize support and get teams back on track.
          </p>
          <div className="auth-visual">
            <div className="visual-header">
              <span>
                <Ticket size={17} /> Incident queue
              </span>
              <ArrowUpRight size={17} />
            </div>
            <div className="visual-row">
              <span className="visual-status critical" />
              <div>
                <b>API access issue</b>
                <small>Investigation in progress</small>
              </div>
              <span className="visual-pill">Critical</span>
            </div>
            <div className="visual-row">
              <span className="visual-status resolved" />
              <div>
                <b>Workspace permissions</b>
                <small>Access restored</small>
              </div>
              <CheckCircle2 size={20} className="visual-check" />
            </div>
            <div className="visual-row">
              <span className="visual-status pending" />
              <div>
                <b>Network connectivity</b>
                <small>Awaiting assignment</small>
              </div>
              <span className="visual-pill amber">Open</span>
            </div>
          </div>
          <div className="auth-benefits">
            <span>
              <Gauge size={18} /> Clear priorities
            </span>
            <span>
              <ShieldCheck size={18} /> Role-based access
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
