import { useEffect, useMemo, useState } from "react";
import { Download, FileText, Loader2, Ticket } from "lucide-react";

import api from "../../api";

import DocumentTripSelector from "../../components/documents/DocumentTripSelector";
import DocumentTable from "../../components/documents/DocumentTable";
import AddDocumentModal from "../../components/documents/AddDocumentModal";

export default function Tickets() {
  const [selectedTrip, setSelectedTrip] = useState("");

  const [customers, setCustomers] = useState([]);
  const [tickets, setTickets] = useState([]);

  const [loading, setLoading] = useState(false);

  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadingAll, setDownloadingAll] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  // =====================================================
  // FETCH
  // =====================================================

  const fetchData = async () => {
    setLoading(true);

    // ===================================================
    // CUSTOMERS
    // ===================================================

    try {
      const customersResponse = await api.get("/customers");

      setCustomers(customersResponse.data || []);
    } catch (error) {
      console.error(
        "GET CUSTOMERS ERROR:",
        error.response?.data || error.message,
      );

      setCustomers([]);
    }

    // ===================================================
    // TICKETS
    // ===================================================

    try {
      const ticketsResponse = await api.get("/tickets");

      setTickets(ticketsResponse.data || []);
    } catch (error) {
      console.error(
        "GET TICKETS ERROR:",
        error.response?.data || error.message,
      );

      setTickets([]);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  // =====================================================
  // CUSTOMERS FOR SELECTED TRIP
  // =====================================================

const filteredCustomers = useMemo(() => {
  if (!selectedTrip) {
    return [];
  }

  return customers.filter((customer) => {
    const customerTripId =
      customer?.tripId?._id ||
      customer?.tripId ||
      customer?.accountId?.tripId?._id ||
      customer?.accountId?.tripId ||
      "";

    return String(customerTripId) === String(selectedTrip);
  });
}, [customers, selectedTrip]);

  // =====================================================
  // TICKETS FOR SELECTED TRIP
  // =====================================================

  const filteredTickets = useMemo(() => {
    if (!selectedTrip) {
      return [];
    }

    return tickets.filter((ticket) => {
      const ticketTripId =
        ticket?.tripId?._id ||
        ticket?.tripId ||
        ticket?.customerId?.tripId?._id ||
        ticket?.customerId?.tripId ||
        ticket?.customerId?.accountId?.tripId?._id ||
        ticket?.customerId?.accountId?.tripId ||
        "";

      return String(ticketTripId) === String(selectedTrip);
    });
  }, [tickets, selectedTrip]);

  // =====================================================
  // DOWNLOAD
  // =====================================================

  const downloadFile = async (document) => {
    if (!document?.image) {
      return;
    }

    try {
      setDownloadingId(String(document._id));

      const fileUrl = document.image.startsWith("http")
        ? document.image
        : `${api.defaults.baseURL.replace("/api", "")}${document.image}`;

      const response = await fetch(fileUrl);

      if (!response.ok) {
        throw new Error("Could not download file");
      }

      const blob = await response.blob();

      const url = window.URL.createObjectURL(blob);

      const link = window.document.createElement("a");

      link.href = url;

      link.download =
        document.image.split("/").pop() || `ticket_${document._id}`;

      window.document.body.appendChild(link);

      link.click();

      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("DOWNLOAD TICKET ERROR:", error);
    } finally {
      setDownloadingId(null);
    }
  };

  // =====================================================
  // DOWNLOAD ALL
  // =====================================================

  const downloadAll = async () => {
    const documentsWithFiles = filteredTickets.filter(
      (ticket) => ticket?.image,
    );

    if (!documentsWithFiles.length) {
      return;
    }

    try {
      setDownloadingAll(true);

      for (const ticket of documentsWithFiles) {
        await downloadFile(ticket);

        await new Promise((resolve) => setTimeout(resolve, 250));
      }
    } finally {
      setDownloadingAll(false);
    }
  };

  // =====================================================
  // ADD
  // =====================================================

  const handleAdd = (customer = null) => {
    setSelectedCustomer(customer);
    setShowAddModal(true);
  };

  // =====================================================
  // EDIT
  // =====================================================

  const handleEdit = (customer, document) => {
    console.log("EDIT TICKET:", customer, document);
  };

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div className="space-y-6">
      {/* =================================================
          TITLE
      ================================================= */}

      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Tickets</h1>

        <p className="mt-1 text-sm text-gray-500">
          View ticket status and manage tickets for a selected trip.
        </p>
      </div>

      {/* =================================================
          TRIP
      ================================================= */}

      <DocumentTripSelector
        selectedTrip={selectedTrip}
        onSelectTrip={setSelectedTrip}
      />

      {/* =================================================
          NO TRIP
      ================================================= */}

      {!selectedTrip ? (
        <div className="flex min-h-[250px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white">
          <Ticket size={40} className="mb-3 text-gray-300" />

          <p className="text-sm font-medium text-gray-600">Select a trip</p>

          <p className="mt-1 text-xs text-gray-400">
            Choose a trip to view its customers and tickets.
          </p>
        </div>
      ) : (
        <>
          {/* =================================================
              TOP
          ================================================= */}

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <FileText size={19} className="text-gray-500" />

                <h2 className="font-semibold text-gray-800">Tickets</h2>
              </div>

              <p className="mt-1 text-sm text-gray-500">
                {filteredCustomers.length} customer
                {filteredCustomers.length !== 1 ? "s" : ""}
              </p>
            </div>

            <button
              type="button"
              disabled={
                !filteredTickets.some((item) => item?.image) || downloadingAll
              }
              onClick={downloadAll}
              className="
                inline-flex
                items-center
                gap-2
                rounded-xl
                bg-gray-900
                px-4
                py-2.5
                text-sm
                font-medium
                text-white
                transition
                hover:bg-gray-800
                disabled:cursor-not-allowed
                disabled:opacity-40
              "
            >
              {downloadingAll ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Download size={17} />
              )}
              Download All
            </button>
          </div>

          {/* =================================================
              TABLE
          ================================================= */}

          <DocumentTable
            customers={filteredCustomers}
            documents={filteredTickets}
            loading={loading}
            documentType="Ticket"
            documentKey="ticketId"
            onDownload={downloadFile}
            downloadingId={downloadingId}
            onAdd={handleAdd}
            onEdit={handleEdit}
          />
        </>
      )}

      {/* =================================================
          ADD TICKET
      ================================================= */}

      {showAddModal && selectedTrip && (
        <AddDocumentModal
          type="ticket"
          tripId={selectedTrip}
          selectedCustomerId={selectedCustomer?._id || ""}
          onClose={() => {
            setShowAddModal(false);
            setSelectedCustomer(null);
          }}
          onSaved={fetchData}
        />
      )}
    </div>
  );
}
