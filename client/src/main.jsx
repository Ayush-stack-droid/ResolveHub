import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate, Outlet, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import { Loading } from './components/UI';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Tickets from './pages/Tickets';
import Auth from './pages/Auth';
import NewTicket from './pages/NewTicket';
import TicketDetail from './pages/TicketDetail';
import Guide from './pages/Guide';
import './styles.css';
function Protected() {
  const { user, loading } = useAuth();
  if (loading) return <Loading label="Checking session…" />;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
function AdminQueue() {
  return useAuth().user.role === 'admin' ? <Tickets /> : <Navigate to="/tickets" replace />;
}
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Auth key="login" />} />
          <Route path="/register" element={<Auth key="register" register />} />
          <Route element={<Protected />}>
            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="tickets" element={<Tickets />} />
              <Route path="queue" element={<AdminQueue />} />
              <Route path="tickets/new" element={<NewTicket />} />
              <Route path="tickets/:id" element={<TicketDetail />} />
              <Route path="guide" element={<Guide />} />
              <Route
                path="*"
                element={
                  <div className="empty">
                    <h2>Page not found</h2>
                    <Link className="button primary" to="/">
                      Go to overview
                    </Link>
                  </div>
                }
              />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
