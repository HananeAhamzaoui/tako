import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./auth/Login";
import RequireAuth from "./auth/RequireAuth";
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
        {/* =================================================
            DEFAULT ROUTE
        ================================================= */}

        <Route
          path="/"
          element={<Navigate to="/dashboard" replace />}
        />

        {/* =================================================
            AUTHENTICATION ROUTES
        ================================================= */}

        <Route
          path="/login"
          element={
            <GuestRoute>
              <Login />
            </GuestRoute>
          }
        />

        {/* =================================================
            PROTECTED ROUTES
        ================================================= */}

        <Route
          element={
            <RequireAuth>
              <Layout />
            </RequireAuth>
          }
        >
          {/* ===============================================
              DASHBOARD
          =============================================== */}

          <Route path="/dashboard" element={<Dashboard />} />

          {/* ===============================================
              USERS
          =============================================== */}

          <Route path="/users" element={<Users />} />

          {/* ===============================================
              ACCOUNTS
          =============================================== */}

          <Route path="/accounts" element={<Accounts />} />

          {/* ===============================================
              CUSTOMERS
          =============================================== */}

          <Route path="/customers" element={<Customers />} />
          <Route path="/customers/:tripId" element={<Customers />} />

          {/* ===============================================
              RESERVATIONS
          =============================================== */}

          <Route path="/reservations" element={<Reservations />} />

          {/* ===============================================
              TRIPS
          =============================================== */}

          <Route path="/trips" element={<Trips />} />
          <Route path="/trips/:id" element={<Trips />} />

          {/* ===============================================
              PROGRAMS
          =============================================== */}

          <Route path="/programs" element={<Programs />} />

          {/* ===============================================
              SOURCES
          =============================================== */}

          <Route path="/sources" element={<Sources />} />

          {/* ===============================================
              AUDIT LOGS
          =============================================== */}

          <Route path="/auditlogs" element={<AuditLogs />} />

          {/* ===============================================
              DOCUMENTS
          =============================================== */}

          <Route path="/documents/passports" element={<Passports />} />
          <Route path="/documents/visas" element={<Visas />} />
          <Route path="/documents/tickets" element={<Tickets />} />

          {/* ===============================================
              NOT FOUND (404)
          =============================================== */}

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;