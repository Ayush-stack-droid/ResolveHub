import { AlertCircle, CheckCircle2, LoaderCircle, Inbox, Layers3 } from 'lucide-react';
import { initials } from '../lib/constants';
export function Brand({ dark = false }) {
  return (
    <div className={'brand ' + (dark ? 'brand-dark' : '')}>
      <span className="brand-icon">
        <Layers3 size={22} strokeWidth={2.6} />
      </span>
      <span>
        resolve<span className="brand-accent">hub</span>
        <small>INCIDENT WORKSPACE</small>
      </span>
    </div>
  );
}
export function Avatar({ name, size = 'normal' }) {
  return (
    <span className={'avatar ' + size} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
export function Status({ value }) {
  return (
    <span className={'pill status-' + value.toLowerCase().replaceAll(' ', '-')}>
      <i />
      {value}
    </span>
  );
}
export function Priority({ value }) {
  return (
    <span className={'priority priority-' + value.toLowerCase()}>
      <span className="priority-icon">
        <i />
        <i />
        <i />
        <i />
      </span>
      {value}
    </span>
  );
}
export function ErrorNotice({ message }) {
  return message ? (
    <div className="notice error" role="alert">
      <AlertCircle size={17} />
      <span>{message}</span>
    </div>
  ) : null;
}
export function SuccessNotice({ message }) {
  return message ? (
    <div className="notice success" role="status">
      <CheckCircle2 size={18} />
      {message}
    </div>
  ) : null;
}
export function Loading({ label = 'Loading workspace…' }) {
  return (
    <div className="loading" role="status">
      <LoaderCircle className="spin" size={25} />
      {label}
    </div>
  );
}
export function Empty({
  title = 'Nothing here yet',
  text = 'Tickets will appear here when available.',
  children,
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Inbox size={26} />
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  );
}
