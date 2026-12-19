import { Link } from 'react-router-dom';
import { ChevronRight, ChevronLeft, ArrowUpRight } from 'lucide-react';
import { Avatar, Status, Priority, Empty } from './UI';
import { dateLabel } from '../lib/constants';
export default function TicketTable({
  tickets,
  compact = false,
  emptyTitle = 'No tickets found',
  emptyText = 'Try a different filter or create a ticket.',
  page,
  pages,
  total,
  onPage,
}) {
  if (!tickets.length) return <Empty title={emptyTitle} text={emptyText} />;
  return (
    <>
      <div className="table-scroll">
        <table className="tickets-table">
          <thead>
            <tr>
              <th>Ticket</th>
              <th>Status</th>
              <th>Priority</th>
              {!compact && <th>Category</th>}
              <th>Assignee</th>
              <th>{compact ? 'Updated' : 'Created'}</th>
              <th>
                <span className="sr-only">View</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((ticket) => (
              <tr key={ticket._id}>
                <td>
                  <Link className="ticket-title" to={'/tickets/' + ticket._id}>
                    {ticket.title}
                  </Link>
                  <span className="ticket-code">
                    {ticket.code}
                    {compact && ' · ' + ticket.category}
                  </span>
                </td>
                <td>
                  <Status value={ticket.status} />
                </td>
                <td>
                  <Priority value={ticket.priority} />
                </td>
                {!compact && <td className="secondary">{ticket.category}</td>}
                <td>
                  <span className="assignee">
                    {ticket.assignee ? (
                      <>
                        <Avatar name={ticket.assignee.name} size="tiny" />
                        <span>{ticket.assignee.name}</span>
                      </>
                    ) : (
                      <span className="muted">Unassigned</span>
                    )}
                  </span>
                </td>
                <td className="date-cell">
                  {dateLabel(compact ? ticket.updatedAt : ticket.createdAt)}
                </td>
                <td>
                  <Link
                    className="row-link"
                    to={'/tickets/' + ticket._id}
                    aria-label={'View ' + ticket.title}
                  >
                    <ArrowUpRight size={17} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {onPage && (
        <div className="pagination">
          <span>
            {total} {total === 1 ? 'ticket' : 'tickets'} · Page {page} of {pages}
          </span>
          <div>
            <button
              className="button small ghost"
              disabled={page <= 1}
              onClick={() => onPage(page - 1)}
            >
              <ChevronLeft size={16} /> Previous
            </button>
            <button
              className="button small ghost"
              disabled={page >= pages}
              onClick={() => onPage(page + 1)}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
