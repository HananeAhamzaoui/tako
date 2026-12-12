
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./auth/Login";
import RequireAuth from "./auth/RequireAuth";
import RequirePermission from "./auth/RequirePermission";
import GuestRoute from "./auth/GuestRoute";

import Layout from "./pages/Layout";

import Dashboard from "./pages/Dashboard";
import Users from "./pages/Users";
import Accounts from "./pages/Accounts";
import Customers from "./pages/Customers";
import Reservations from "./pages/Reservations";
import Trips from "./pages/Trips";
import Programs from "./pages/Programs";
import Sources from "./pages/Sources";
import AuditLogs from "./pages/AuditLogs";

import Passports from "./pages/documents/Passports";
import Visas from "./pages/documents/Visas";
import Tickets from "./pages/documents/Tickets";

import NotFound from "./pages/NotFound";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* DEFAULT ROUTE */}

        <Route
          path="/"
          element={<Navigate to="/dashboard" replace />}
        />

        {/* AUTHENTICATION */}

        <Route
          path="/login"
          element={
            <GuestRoute>
              <Login />
            </GuestRoute>
          }
        />

        {/* PROTECTED ROUTES */}

        <Route
          element={
            <RequireAuth>
              <Layout />
            </RequireAuth>
          }
        >
          {/* DASHBOARD */}

          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          {/* USERS */}

          <Route
            path="/users"
            element={
              <RequirePermission permission="users.read">
                <Users />
              </RequirePermission>
            }
          />

          {/* ACCOUNTS */}

          <Route
            path="/accounts"
            element={
              <RequirePermission permission="accounts.read">
                <Accounts />
              </RequirePermission>
            }
          />

          {/* CUSTOMERS */}

          <Route
            path="/customers"
            element={
              <RequirePermission permission="customers.read">
                <Customers />
              </RequirePermission>
            }
          />

          <Route
            path="/customers/:tripId"
            element={
              <RequirePermission permission="customers.read">
                <Customers />
              </RequirePermission>
            }
          />

          {/* RESERVATIONS */}

          <Route
            path="/reservations"
            element={
              <RequirePermission permission="reservations.read">
                <Reservations />
              </RequirePermission>
            }
          />

          {/* TRIPS */}

          <Route
            path="/trips"
            element={
              <RequirePermission permission="trips.read">
                <Trips />
              </RequirePermission>
            }
          />

          <Route
            path="/trips/:id"
            element={
              <RequirePermission permission="trips.read">
                <Trips />
              </RequirePermission>
            }
          />

          {/* PROGRAMS */}

          <Route
            path="/programs"
            element={
              <RequirePermission permission="programs.read">
                <Programs />
              </RequirePermission>
            }
          />

          {/* SOURCES */}

          <Route
            path="/sources"
            element={
              <RequirePermission permission="sources.read">
                <Sources />
              </RequirePermission>
            }
          />

          {/* AUDIT LOGS */}

          <Route
            path="/auditlogs"
            element={
              <RequirePermission permission="auditLogs.read">
                <AuditLogs />
              </RequirePermission>
            }
          />

          {/* DOCUMENTS */}

          <Route
            path="/documents/passports"
            element={
              <RequirePermission permission="passports.read">
                <Passports />
              </RequirePermission>
            }
          />

          <Route
            path="/documents/visas"
            element={
              <RequirePermission permission="visas.read">
                <Visas />
              </RequirePermission>
            }
          />

          <Route
            path="/documents/tickets"
            element={
              <RequirePermission permission="tickets.read">
                <Tickets />
              </RequirePermission>
            }
          />

          {/* NOT FOUND */}

          <Route
            path="*"
            element={<NotFound />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
