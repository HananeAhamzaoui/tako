import { useEffect, useMemo, useState } from "react";
import { Download, FileText, Loader2, Stamp } from "lucide-react";
import Swal from "sweetalert2";

import api from "../../api";

import DocumentTripSelector from "../../components/documents/DocumentTripSelector";
import DocumentTable from "../../components/documents/DocumentTable";
import AddDocumentModal from "../../components/documents/AddDocumentModal";

export default function Visas() {
  const [selectedTrip, setSelectedTrip] = useState("");

  const [customers, setCustomers] = useState([]);
  const [visas, setVisas] = useState([]);

  const [loading, setLoading] = useState(false);

  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadingAll, setDownloadingAll] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [deletingId, setDeletingId] = useState(null);

  // =====================================================
  // FETCH
  // =====================================================

  const fetchData = async () => {
    try {
      setLoading(true);

      const [customersResponse, visasResponse] = await Promise.all([
        api.get("/customers"),
        api.get("/visas"),
      ]);

      setCustomers(customersResponse.data || []);
      setVisas(visasResponse.data || []);
    } catch (error) {
      console.error(
        "GET VISA DATA ERROR:",
        error.response?.data || error.message,
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // =====================================================
  // CUSTOMERS FOR TRIP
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
  // VISAS FOR TRIP
  // =====================================================

  const filteredVisas = useMemo(() => {
    if (!selectedTrip) {
      return [];
    }

    return visas.filter((visa) => {
      const visaTripId =
        visa?.tripId?._id ||
        visa?.tripId ||
        visa?.customerId?.tripId?._id ||
        visa?.customerId?.tripId ||
        "";

      return String(visaTripId) === String(selectedTrip);
    });
  }, [visas, selectedTrip]);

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

      link.download = document.image.split("/").pop() || `visa_${document._id}`;

      window.document.body.appendChild(link);

      link.click();

      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("DOWNLOAD VISA ERROR:", error);
    } finally {
      setDownloadingId(null);
    }
  };

  // =====================================================
  // DOWNLOAD ALL
  // =====================================================

  const downloadAll = async () => {
    const documentsWithFiles = filteredVisas.filter((visa) => visa?.image);

    if (!documentsWithFiles.length) {
      return;
    }

    try {
      setDownloadingAll(true);

      for (const visa of documentsWithFiles) {
        await downloadFile(visa);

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
  // DELETE
  // =====================================================

  const handleDelete = async (document) => {
    if (!document?._id) {
      return;
    }

    const result = await Swal.fire({
      title: "Delete visa?",
      text: "This visa will be removed from this customer.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#dc2626",
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      setDeletingId(String(document._id));

      await api.delete(`/visas/${document._id}`);

      await fetchData();

      Swal.fire({
        icon: "success",
        title: "Deleted",
        text: "Visa deleted successfully.",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error(
        "DELETE VISA ERROR:",
        error.response?.data || error.message,
      );

      Swal.fire({
        icon: "error",
        title: "Error",
        text: error.response?.data?.message || "Could not delete visa.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  // =====================================================
  // EDIT
  // =====================================================

  const handleEdit = (document) => {
    console.log("EDIT VISA:", document);
  };

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div className="space-y-6">
      {/* TITLE */}

      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Visas</h1>

        <p className="mt-1 text-sm text-gray-500">
          View visa status and manage visas for a selected trip.
        </p>
      </div>

      {/* TRIP */}

      <DocumentTripSelector
        selectedTrip={selectedTrip}
        onSelectTrip={setSelectedTrip}
      />

      {/* NO TRIP */}

      {!selectedTrip ? (
        <div className="flex min-h-[250px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white">
          <Stamp size={40} className="mb-3 text-gray-300" />

          <p className="text-sm font-medium text-gray-600">Select a trip</p>

          <p className="mt-1 text-xs text-gray-400">
            Choose a trip to view its customers and visas.
          </p>
        </div>
      ) : (
        <>
          {/* TOP */}

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <FileText size={19} className="text-gray-500" />

                <h2 className="font-semibold text-gray-800">Visas</h2>
              </div>

              <p className="mt-1 text-sm text-gray-500">
                {filteredCustomers.length} customer
                {filteredCustomers.length !== 1 ? "s" : ""}
              </p>
            </div>

            <button
              type="button"
              disabled={
                !filteredVisas.some((item) => item.image) || downloadingAll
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

          {/* TABLE */}

          <DocumentTable
            customers={filteredCustomers}
            documents={filteredVisas}
            loading={loading}
            documentType="Visa"
            documentKey="visaId"
            onDownload={downloadFile}
            downloadingId={downloadingId}
            onAdd={handleAdd}
            onEdit={handleEdit}
            onDelete={handleDelete}
            deletingId={deletingId}
          />
        </>
      )}

      {/* ADD */}

      {showAddModal && selectedTrip && (
        <AddDocumentModal
          type="visa"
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
