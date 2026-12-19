import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Ticket,
  ShieldCheck,
  MessageSquare,
  CircleCheck,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
export default function Guide() {
  const { user } = useAuth();
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Help & guide</h1>
          <p>Everything you need to use your incident workspace.</p>
        </div>
      </div>
      <section className="panel guide-panel">
        <div className="panel-heading">
          <h2>How tickets work</h2>
        </div>
        <div className="guide-steps">
          {[
            [
              Ticket,
              'Report an issue',
              'Create a ticket with a specific title, incident description, category and priority.',
            ],
            [
              ShieldCheck,
              'Review & assign',
              'Administrators review incoming tickets, edit priority and assign ownership.',
            ],
            [
              MessageSquare,
              'Collaborate',
              'Add comments with useful updates. The activity log records changes.',
            ],
            [
              CircleCheck,
              'Resolve & close',
              'Administrators can resolve or close a ticket and reopen it when necessary.',
            ],
          ].map(([Icon, title, body]) => (
            <div key={title}>
              <span className="metric-icon teal">
                <Icon size={21} />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            </div>
          ))}
        </div>
        <Link className="button primary" to="/tickets/new">
          Create a ticket <ArrowRight size={17} />
        </Link>
      </section>
      <section className="panel guide-panel">
        <div className="panel-heading">
          <h2>Your access</h2>
        </div>
        <p>
          {user.role === 'admin'
            ? 'Administrators can view all tickets, manage assignments and statuses, edit details, comment, and delete tickets.'
            : 'Requesters can view their own tickets, edit and delete their open tickets, and comment on tickets that are not closed.'}
        </p>
        <div className="inline-info">
          <AlertTriangle size={19} /> Do not include passwords, private keys or other sensitive
          credentials in a ticket.
        </div>
      </section>
    </>
  );
}
