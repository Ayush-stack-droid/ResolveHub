import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Ticket,
  CirclePlus,
  CircleHelp,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  Headset,
  Inbox,
  ArrowUpRight,
  PanelTop,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { Brand, Avatar } from './UI';
export default function Layout() {
  const { user, logout } = useAuth();
  const [mobile, setMobile] = useState(false);
  const [profile, setProfile] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = user.role === 'admin';
  const all = isAdmin ? 'All tickets' : 'My tickets';
  const nav = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/tickets', label: all, icon: Ticket },
    ...(isAdmin ? [{ to: '/queue', label: 'My queue', icon: Inbox }] : []),
  ];
  const title =
    location.pathname === '/'
      ? 'Overview'
      : location.pathname === '/queue'
        ? 'My queue'
        : location.pathname === '/tickets/new'
          ? 'New ticket'
          : location.pathname.startsWith('/tickets/')
            ? 'Ticket details'
            : location.pathname === '/guide'
              ? 'Help & guide'
              : all;
  return (
    <div className="app-shell">
      {mobile && (
        <button
          className="sidebar-backdrop"
          onClick={() => setMobile(false)}
          aria-label="Close navigation"
        />
      )}
      <aside className={'sidebar ' + (mobile ? 'sidebar-open' : '')}>
        <Brand dark />
        <div className="workspace">
          <span className="workspace-icon">
            <Headset size={19} />
          </span>
          <div>
            <b>Support workspace</b>
            <small>{isAdmin ? 'Admin console' : 'Requester portal'}</small>
          </div>
        </div>
        <button
          className="button sidebar-create"
          onClick={() => {
            navigate('/tickets/new');
            setMobile(false);
          }}
        >
          <CirclePlus size={19} /> New ticket
        </button>
        <nav aria-label="Main navigation">
          <span className="nav-caption">WORKSPACE</span>
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end || to === '/tickets'}
              onClick={() => setMobile(false)}
              className={({ isActive }) =>
                'nav-link ' +
                (isActive || (to === '/tickets' && location.pathname.startsWith('/tickets/'))
                  ? 'active'
                  : '')
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
          <span className="nav-caption lower">RESOURCES</span>
          <NavLink
            to="/guide"
            onClick={() => setMobile(false)}
            className={({ isActive }) => 'nav-link ' + (isActive ? 'active' : '')}
          >
            <CircleHelp size={18} />
            <span>Help & guide</span>
          </NavLink>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <div className="note-icon">
              <PanelTop size={18} />
            </div>
            <b>Keep support moving.</b>
            <p>Track issues from report to resolution.</p>
            <NavLink to="/guide" onClick={() => setMobile(false)}>
              Workspace guide <ArrowUpRight size={13} />
            </NavLink>
          </div>
          <div className="sidebar-user">
            <Avatar name={user.name} />
            <div>
              <strong>{user.name}</strong>
              <small>{isAdmin ? 'Administrator' : 'Requester'}</small>
            </div>
            <button
              onClick={logout}
              className="icon-btn logout"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="icon-btn mobile-toggle"
              aria-label={mobile ? 'Close menu' : 'Open menu'}
              onClick={() => setMobile(!mobile)}
            >
              {mobile ? <X /> : <Menu />}
            </button>
            <span className="crumb-root">Workspace</span>
            <ChevronRight size={15} />
            <b>{title}</b>
          </div>
          <div className="header-actions">
            <span className="live-indicator">
              <i /> {isAdmin ? 'Admin workspace' : 'Requester workspace'}
            </span>
            <span className="header-separator" />
            <div className="profile-wrap">
              <button
                className="profile-button"
                onClick={() => setProfile((p) => !p)}
                aria-expanded={profile}
              >
                <Avatar name={user.name} size="small" />
                <span>{user.name.split(' ')[0]}</span>
                <ChevronDown size={15} />
              </button>
              {profile && (
                <div className="profile-menu">
                  <div>
                    <b>{user.name}</b>
                    <small>{user.email}</small>
                  </div>
                  <button
                    onClick={() => {
                      setProfile(false);
                      logout();
                    }}
                  >
                    <LogOut size={16} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="main-content">
          <Outlet />
        </main>
        <footer className="footer">
          <span>ResolveHub · Incident management</span>
          <span>Support workspace</span>
        </footer>
      </div>
    </div>
  );
}
