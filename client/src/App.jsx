import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./auth/Login";
import RequireAuth from "./auth/RequireAuth";
import GuestRoute from "./auth/GuestRoute";

import Layout from "./pages/Layout";

import Dashboard from "./pages/Dashboard";
import Users from "./pages/Users";
import Accounts from "./pages/Accounts";
import Customers from "./pages/Customers";
import Trips from "./pages/Trips";
import Programs from "./pages/Programs";

import Passports from "./pages/documents/Passports";
import Visas from "./pages/documents/Visas";
import Tickets from "./pages/documents/Tickets";

import AuditLogs from "./pages/AuditLogs";
import Reservations from "./pages/Reservations";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* =================================================
            DEFAULT
        ================================================= */}

        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* =================================================
            LOGIN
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
            PROTECTED APP
        ================================================= */}

        <Route
          element={
            <RequireAuth>
              <Layout />
            </RequireAuth>
          }
        >
          {/* =================================================
              DASHBOARD
          ================================================= */}

          <Route path="/dashboard" element={<Dashboard />} />

          {/* =================================================
              USERS
          ================================================= */}

          <Route path="/users" element={<Users />} />

          {/* =================================================
              ACCOUNTS
          ================================================= */}

          <Route path="/accounts" element={<Accounts />} />

          {/* =================================================
              CUSTOMERS
          ================================================= */}

          <Route path="/customers" element={<Customers />} />

          <Route path="/customers/:tripId" element={<Customers />} />

          {/* =================================================
              RESERVATIONS
          ================================================= */}

          <Route path="/reservations" element={<Reservations />} />

          {/* =================================================
              TRIPS
          ================================================= */}

          {/* Trip list */}
          <Route path="/trips" element={<Trips />} />

          <Route path="/trips/:id" element={<Trips />} />

          {/* =================================================
              PROGRAMS
          ================================================= */}

          <Route path="/programs" element={<Programs />} />

          {/* =================================================
              AUDIT LOGS
          ================================================= */}

          <Route path="/auditlogs" element={<AuditLogs />} />

          {/* =================================================
              DOCUMENTS
          ================================================= */}

          <Route path="/documents/passports" element={<Passports />} />

          <Route path="/documents/visas" element={<Visas />} />

          <Route path="/documents/tickets" element={<Tickets />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
