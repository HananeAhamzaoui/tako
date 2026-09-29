import { useEffect, useMemo, useState } from "react";

import {
  Download,
  FileText,
  Loader2,
  Ticket as TicketIcon,
  Upload,
  X,
  CheckCircle2,
  AlertTriangle,
  CircleX,
  Users,
  Clock3,
  FolderArchive,
  TicketCheck,
} from "lucide-react";

import Swal from "sweetalert2";

import api from "../../api";

import DocumentTable from "../../components/documents/DocumentTable";
import AddDocumentModal from "../../components/documents/AddDocumentModal";
import DocumentPreview from "../../components/customers/DocumentPreview";
import TripSelect from "../../components/TripSelect";

import { downloadDocumentsAsZip } from "../../utils/downloadDocumentsAsZip";

// =====================================================
// PERMISSIONS
// =====================================================

const user = (() => {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
})();

const permissions = Array.isArray(user?.permissions)
  ? user.permissions
  : Array.isArray(user?.role?.permissions)
    ? user.role.permissions
    : [];

const hasPermission = (key) =>
  permissions.some((item) =>
    typeof item === "string" ? item === key : item?.key === key,
  );

export default function Tickets() {
  const [selectedTrip, setSelectedTrip] = useState("");

  const [customers, setCustomers] = useState([]);
  const [tickets, setTickets] = useState([]);

  const [preview, setPreview] = useState(null);

  const [loading, setLoading] = useState(false);

  const [downloadingId, setDownloadingId] = useState(null);

  const [downloadingAll, setDownloadingAll] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);

  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [editingDocument, setEditingDocument] = useState(null);

  const [deletingId, setDeletingId] = useState(null);

  // =====================================================
  // BULK TICKET PDF IMPORT
  // =====================================================

  const [showBulkUpload, setShowBulkUpload] = useState(false);

  const [bulkFile, setBulkFile] = useState(null);

  const [bulkUploading, setBulkUploading] = useState(false);

  const [bulkResult, setBulkResult] = useState(null);

  // =====================================================
  // PERMISSIONS
  // =====================================================

  const canReadTickets = hasPermission("tickets.read");

  const canCreateTickets = hasPermission("tickets.create");

  const canUpdateTickets = hasPermission("tickets.update");

  const canDeleteTickets = hasPermission("tickets.delete");

  // =====================================================
  // FETCH
  // =====================================================

  const fetchData = async () => {
    try {
      setLoading(true);

      const [customersResponse, ticketsResponse] = await Promise.all([
        api.get("/customers"),
        api.get("/tickets"),
      ]);

      setCustomers(
        Array.isArray(customersResponse.data) ? customersResponse.data : [],
      );

      setTickets(
        Array.isArray(ticketsResponse.data) ? ticketsResponse.data : [],
      );
    } catch (error) {
      console.error(
        "GET TICKET DATA ERROR:",
        error.response?.data || error.message,
      );

      Swal.fire({
        icon: "error",
        title: "حدث خطأ",
        text: error.response?.data?.message || "تعذر تحميل بيانات التذاكر.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // =====================================================
  // CUSTOMERS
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
  // TICKETS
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
  // STATS
  // =====================================================

  const ticketStats = useMemo(() => {
    const required = filteredCustomers.filter(
      (customer) => customer?.ticketRequired === true,
    ).length;

    const issued = filteredTickets.filter((ticket) =>
      Boolean(
        ticket?.image ||
        ticket?.file ||
        ticket?.fileUrl ||
        ticket?.url ||
        ticket?.path,
      ),
    ).length;

    const pending = Math.max(required - issued, 0);

    return {
      customers: filteredCustomers.length,
      required,
      issued,
      pending,
    };
  }, [filteredCustomers, filteredTickets]);

  const hasTicketFiles = filteredTickets.some(
    (item) =>
      item?.image || item?.file || item?.fileUrl || item?.url || item?.path,
  );

  // =====================================================
  // FILE URL
  // =====================================================

  const getFileUrl = (document) => {
    if (!document) {
      return "";
    }

    const file =
      document.image ||
      document.file ||
      document.fileUrl ||
      document.url ||
      document.path ||
      "";

    if (!file) {
      return "";
    }

    if (String(file).startsWith("http")) {
      return file;
    }

    const baseURL = api.defaults.baseURL || "";

    const serverURL = baseURL.replace(/\/api\/?$/, "");

    return `${serverURL}${file}`;
  };

  // =====================================================
  // PREVIEW
  // =====================================================

  const openPreview = (document) => {
    const fileUrl = getFileUrl(document);

    if (!fileUrl) {
      return;
    }

    setPreview({
      url: fileUrl,
      type: "ticket",
    });
  };

  const closePreview = () => {
    setPreview(null);
  };

  // =====================================================
  // DOWNLOAD
  // =====================================================

  const downloadFile = async (document) => {
    if (!document?._id) {
      return;
    }

    const fileUrl = getFileUrl(document);

    if (!fileUrl) {
      return;
    }

    try {
      setDownloadingId(String(document._id));

      const response = await fetch(fileUrl);

      if (!response.ok) {
        throw new Error(`تعذر تحميل الملف (${response.status})`);
      }

      const blob = await response.blob();

      const url = window.URL.createObjectURL(blob);

      const link = window.document.createElement("a");

      link.href = url;

      const file =
        document.image ||
        document.file ||
        document.fileUrl ||
        document.url ||
        document.path ||
        "";

      link.download = String(file).split("/").pop() || `ticket_${document._id}`;

      window.document.body.appendChild(link);

      link.click();

      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("DOWNLOAD TICKET ERROR:", error);

      Swal.fire({
        icon: "error",
        title: "فشل التحميل",
        text: error.message || "تعذر تحميل ملف التذكرة.",
      });
    } finally {
      setDownloadingId(null);
    }
  };

  // =====================================================
  // DOWNLOAD ALL AS ZIP
  // =====================================================

  const downloadAll = async () => {
    const documentsWithFiles = filteredTickets.filter(
      (ticket) =>
        ticket?.image ||
        ticket?.file ||
        ticket?.fileUrl ||
        ticket?.url ||
        ticket?.path,
    );

    if (!documentsWithFiles.length) {
      Swal.fire({
        icon: "info",
        title: "لا توجد ملفات",
        text: "لا توجد تذاكر متاحة للتحميل.",
      });

      return;
    }

    try {
      setDownloadingAll(true);

      const addedFiles = await downloadDocumentsAsZip({
        documents: documentsWithFiles,
        getFileUrl,
        documentType: "tickets",
      });

      Swal.fire({
        icon: "success",
        title: "تم إنشاء الملف المضغوط",
        text: `تمت إضافة ${addedFiles} تذكرة إلى ملف ZIP واحد.`,
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error("DOWNLOAD TICKETS ZIP ERROR:", error);

      Swal.fire({
        icon: "error",
        title: "فشل التحميل",
        text:
          error.message === "NO_FILES"
            ? "لا توجد ملفات تذاكر متاحة."
            : error.message === "NO_FILES_DOWNLOADED"
              ? "تعذر تحميل ملفات التذاكر."
              : "تعذر إنشاء ملف ZIP.",
      });
    } finally {
      setDownloadingAll(false);
    }
  };

  // =====================================================
  // ADD
  // =====================================================

  const handleAdd = (customer, document) => {
    setSelectedCustomer(customer);

    setEditingDocument(document || null);

    setShowAddModal(true);
  };

  // =====================================================
  // EDIT
  // =====================================================

  const handleEdit = (customer, document) => {
    if (!document?._id) {
      return;
    }

    setSelectedCustomer(customer);

    setEditingDocument(document);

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
      title: "إزالة بيانات التذكرة؟",
      text: "سيتم حذف بيانات التذكرة.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "إزالة",
      cancelButtonText: "إلغاء",
      confirmButtonColor: "#dc2626",
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      setDeletingId(String(document._id));

      await api.put(`/tickets/${document._id}`, {
        image: "",
        file: "",
        fileUrl: "",
        url: "",
        path: "",
      });

      await fetchData();

      Swal.fire({
        icon: "success",
        title: "تمت الإزالة",
        text: "تمت إزالة بيانات التذكرة بنجاح.",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error(
        "CLEAR TICKET ERROR:",
        error.response?.data || error.message,
      );

      Swal.fire({
        icon: "error",
        title: "حدث خطأ",
        text: error.response?.data?.message || "تعذر إزالة بيانات التذكرة.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  // =====================================================
  // CLOSE MODAL
  // =====================================================

  const closeModal = () => {
    setShowAddModal(false);
    setSelectedCustomer(null);
    setEditingDocument(null);
  };

  const canOpenDocumentModal = editingDocument
    ? canUpdateTickets
    : canCreateTickets;

  // =====================================================
  // BULK UPLOAD
  // =====================================================

  const openBulkUpload = () => {
    setBulkFile(null);
    setBulkResult(null);
    setShowBulkUpload(true);
  };

  const closeBulkUpload = () => {
    if (bulkUploading) {
      return;
    }

    setShowBulkUpload(false);
    setBulkFile(null);
    setBulkResult(null);
  };

  const handleBulkFileChange = (event) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) {
      return;
    }

    if (selectedFile.type !== "application/pdf") {
      Swal.fire({
        icon: "error",
        title: "ملف غير صالح",
        text: "يرجى اختيار ملف PDF.",
      });

      event.target.value = "";

      return;
    }

    setBulkFile(selectedFile);
    setBulkResult(null);
  };

  const handleBulkTicketUpload = async () => {
    if (!selectedTrip) {
      Swal.fire({
        icon: "warning",
        title: "اختر رحلة",
        text: "يرجى اختيار رحلة قبل استيراد التذاكر.",
      });

      return;
    }

    if (!bulkFile) {
      Swal.fire({
        icon: "warning",
        title: "اختر ملف PDF",
        text: "يرجى اختيار ملف التذاكر PDF.",
      });

      return;
    }

    try {
      setBulkUploading(true);
      setBulkResult(null);

      const formData = new FormData();

      formData.append("file", bulkFile);

      // IMPORTANT:
      // Keep the exact existing TripSelect relationship.
      formData.append("tripId", selectedTrip);

      const response = await api.post("/documents/tickets/split", formData);

      setBulkResult(response.data);

      await fetchData();
    } catch (error) {
      console.error(
        "BULK TICKET UPLOAD ERROR:",
        error.response?.data || error.message,
      );

      Swal.fire({
        icon: "error",
        title: "فشل الاستيراد",
        text:
          error.response?.data?.message ||
          error.response?.data?.error ||
          error.message ||
          "تعذر معالجة ملف التذاكر.",
      });
    } finally {
      setBulkUploading(false);
    }
  };

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div
      dir="rtl"
      className="
        min-h-full
        bg-gradient-to-br
        from-slate-50
        via-white
        to-slate-100
        px-4
        py-5
        sm:px-6
        lg:px-8
      "
    >
      <div className="mx-auto max-w-[1700px] space-y-6">
        {/* =================================================
            HERO
        ================================================= */}

        <div
          className="
            relative
            overflow-hidden
            rounded-[28px]
            border
            border-slate-200
            bg-white
            p-6
            shadow-[0_12px_40px_rgba(15,23,42,0.06)]
            sm:p-8
          "
        >
          <div
            className="
              pointer-events-none
              absolute
              -left-16
              -top-20
              h-56
              w-56
              rounded-full
              bg-blue-100/70
              blur-3xl
            "
          />

          <div
            className="
              pointer-events-none
              absolute
              -bottom-24
              right-10
              h-64
              w-64
              rounded-full
              bg-cyan-100/60
              blur-3xl
            "
          />

          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div
                className="
                  flex
                  h-14
                  w-14
                  shrink-0
                  items-center
                  justify-center
                  rounded-2xl
                  bg-gradient-to-br
                  from-blue-600
                  to-cyan-600
                  text-white
                  shadow-lg
                  shadow-blue-200
                "
              >
                <TicketIcon size={27} />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                    التذاكر
                  </h1>

                  {selectedTrip && (
                    <span
                      className="
                        rounded-full
                        border
                        border-blue-200
                        bg-blue-50
                        px-3
                        py-1
                        text-xs
                        font-bold
                        text-blue-700
                      "
                    >
                      الرحلة محددة
                    </span>
                  )}
                </div>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                  إدارة تذاكر السفر ومتابعة حالة كل عميل واستيراد ملفات التذاكر
                  دفعة واحدة.
                </p>
              </div>
            </div>

            {selectedTrip && canReadTickets && (
              <button
                type="button"
                disabled={!hasTicketFiles || downloadingAll}
                onClick={downloadAll}
                title="تحميل جميع التذاكر"
                className="
                  inline-flex
                  items-center
                  justify-center
                  gap-2
                  rounded-2xl
                  bg-slate-900
                  px-5
                  py-3
                  text-sm
                  font-bold
                  text-white
                  shadow-lg
                  shadow-slate-200
                  transition
                  hover:-translate-y-0.5
                  hover:bg-slate-800
                  disabled:cursor-not-allowed
                  disabled:opacity-40
                "
              >
                {downloadingAll ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <FolderArchive size={18} />
                )}

                {downloadingAll ? "جاري إنشاء ZIP..." : "تحميل الكل"}
              </button>
            )}
          </div>
        </div>

        {/* =================================================
            TRIP SELECT
        ================================================= */}

        <div
          className="
            rounded-[24px]
            border
            border-slate-200
            bg-white
            p-4
            shadow-[0_8px_30px_rgba(15,23,42,0.05)]
            sm:p-5
          "
        >
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <TicketIcon size={16} />
            </div>

            <div>
              <p className="text-sm font-bold text-slate-800">اختر الرحلة</p>

              <p className="text-xs text-slate-400">
                حدد الرحلة لعرض العملاء والتذاكر الخاصة بها.
              </p>
            </div>
          </div>

          <TripSelect tripId={selectedTrip} setTripId={setSelectedTrip} />
        </div>

        {/* =================================================
            NO TRIP
        ================================================= */}

        {!selectedTrip ? (
          <div
            className="
              flex
              min-h-[320px]
              flex-col
              items-center
              justify-center
              rounded-[28px]
              border
              border-dashed
              border-slate-300
              bg-white
              px-6
              text-center
              shadow-[0_8px_30px_rgba(15,23,42,0.04)]
            "
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-300">
              <TicketIcon size={30} />
            </div>

            <p className="mt-5 text-base font-bold text-slate-700">
              لم يتم اختيار رحلة
            </p>

            <p className="mt-1 max-w-md text-sm text-slate-400">
              اختر رحلة من القائمة أعلاه لعرض العملاء والتذاكر الخاصة بها.
            </p>
          </div>
        ) : !canReadTickets ? (
          <div
            className="
              flex
              min-h-[320px]
              items-center
              justify-center
              rounded-[28px]
              border
              border-slate-200
              bg-white
              shadow-[0_8px_30px_rgba(15,23,42,0.04)]
            "
          >
            <p className="text-sm font-bold text-slate-500">
              ليس لديك صلاحية عرض التذاكر
            </p>
          </div>
        ) : (
          <>
            {/* =================================================
                STATS
            ================================================= */}

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                    <Users size={19} />
                  </div>

                  <span className="text-[11px] font-bold text-slate-400">
                    العملاء
                  </span>
                </div>

                <p className="mt-4 text-2xl font-extrabold text-slate-900">
                  {ticketStats.customers}
                </p>

                <p className="mt-1 text-xs text-slate-400">إجمالي العملاء</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <TicketCheck size={19} />
                  </div>

                  <span className="text-[11px] font-bold text-slate-400">
                    مطلوبة
                  </span>
                </div>

                <p className="mt-4 text-2xl font-extrabold text-slate-900">
                  {ticketStats.required}
                </p>

                <p className="mt-1 text-xs text-slate-400">تذاكر مطلوبة</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <CheckCircle2 size={19} />
                  </div>

                  <span className="text-[11px] font-bold text-slate-400">
                    مكتملة
                  </span>
                </div>

                <p className="mt-4 text-2xl font-extrabold text-slate-900">
                  {ticketStats.issued}
                </p>

                <p className="mt-1 text-xs text-slate-400">تذاكر متوفرة</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <Clock3 size={19} />
                  </div>

                  <span className="text-[11px] font-bold text-slate-400">
                    قيد الانتظار
                  </span>
                </div>

                <p className="mt-4 text-2xl font-extrabold text-slate-900">
                  {ticketStats.pending}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  تذاكر قيد الانتظار
                </p>
              </div>
            </div>

            {/* =================================================
                TABLE HEADER
            ================================================= */}

            <div
              className="
                flex
                flex-col
                gap-3
                rounded-[24px]
                border
                border-slate-200
                bg-white
                p-5
                shadow-sm
                sm:flex-row
                sm:items-center
                sm:justify-between
              "
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <FileText size={19} />
                </div>

                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    ملفات التذاكر
                  </h2>

                  <p className="mt-1 text-xs text-slate-400">
                    {filteredCustomers.length}{" "}
                    {filteredCustomers.length === 1 ? "عميل" : "عملاء"} في
                    الرحلة الحالية
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-500">
                  {
                    filteredTickets.filter(
                      (item) =>
                        item?.image ||
                        item?.file ||
                        item?.fileUrl ||
                        item?.url ||
                        item?.path,
                    ).length
                  }{" "}
                  ملف متاح
                </span>

                {canCreateTickets && (
                  <button
                    type="button"
                    onClick={openBulkUpload}
                    disabled={bulkUploading}
                    title="استيراد ملف تذاكر PDF"
                    aria-label="استيراد ملف تذاكر PDF"
                    className="
                      inline-flex
                      h-10
                      w-10
                      items-center
                      justify-center
                      rounded-xl
                      border
                      border-blue-200
                      bg-blue-50
                      text-blue-700
                      transition
                      hover:border-blue-300
                      hover:bg-blue-100
                      disabled:cursor-not-allowed
                      disabled:opacity-50
                    "
                  >
                    <Upload size={18} />
                  </button>
                )}
              </div>
            </div>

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
              onDelete={handleDelete}
              deletingId={deletingId}
              onPreview={openPreview}
              canRead={canReadTickets}
              canCreate={canCreateTickets}
              canUpdate={canUpdateTickets}
              canDelete={canDeleteTickets}
            />
          </>
        )}

        {/* =================================================
            ADD / EDIT MODAL
        ================================================= */}

        {showAddModal && selectedTrip && canOpenDocumentModal && (
          <AddDocumentModal
            type="ticket"
            tripId={selectedTrip}
            selectedCustomerId={selectedCustomer?._id || ""}
            document={editingDocument}
            onClose={closeModal}
            onSaved={async () => {
              await fetchData();
            }}
          />
        )}

        {/* =================================================
            PREVIEW
        ================================================= */}

        {preview && canReadTickets && (
          <DocumentPreview preview={preview} onClose={closePreview} />
        )}

        {/* =================================================
            BULK UPLOAD MODAL
        ================================================= */}

        {showBulkUpload && canCreateTickets && (
          <div
            dir="rtl"
            className="
              fixed
              inset-0
              z-[100]
              flex
              items-center
              justify-center
              bg-slate-950/50
              p-4
              backdrop-blur-sm
            "
          >
            <button
              type="button"
              onClick={closeBulkUpload}
              disabled={bulkUploading}
              className="absolute inset-0 cursor-default"
              aria-label="إغلاق"
            />

            <div
              className="
                relative
                z-10
                w-full
                max-w-2xl
                overflow-hidden
                rounded-[28px]
                border
                border-slate-200
                bg-white
                shadow-[0_25px_100px_rgba(15,23,42,0.25)]
              "
            >
              {/* MODAL HEADER */}

              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Upload size={19} />
                  </div>

                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      استيراد التذاكر
                    </h2>

                    <p className="mt-1 text-xs text-slate-400">
                      ارفع ملف PDF الكامل لتذاكر هذه الرحلة.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeBulkUpload}
                  disabled={bulkUploading}
                  className="
                    flex
                    h-9
                    w-9
                    items-center
                    justify-center
                    rounded-xl
                    bg-slate-100
                    text-slate-500
                    transition
                    hover:bg-slate-200
                    disabled:opacity-40
                  "
                >
                  <X size={17} />
                </button>
              </div>

              <div className="max-h-[75vh] space-y-5 overflow-y-auto p-6">
                {!bulkResult ? (
                  <>
                    {/* FILE PICKER */}

                    <label
                      className="
                        flex
                        cursor-pointer
                        flex-col
                        items-center
                        justify-center
                        rounded-2xl
                        border-2
                        border-dashed
                        border-slate-200
                        bg-slate-50
                        px-6
                        py-10
                        text-center
                        transition
                        hover:border-blue-300
                        hover:bg-blue-50/40
                      "
                    >
                      <div
                        className="
                          flex
                          h-16
                          w-16
                          items-center
                          justify-center
                          rounded-2xl
                          bg-white
                          text-blue-600
                          shadow-sm
                        "
                      >
                        <Upload size={26} />
                      </div>

                      <p className="mt-4 max-w-full truncate px-4 text-sm font-bold text-slate-700">
                        {bulkFile ? bulkFile.name : "اختر ملف التذاكر PDF"}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">PDF فقط</p>

                      <input
                        type="file"
                        accept="application/pdf"
                        disabled={bulkUploading}
                        onChange={handleBulkFileChange}
                        className="hidden"
                      />
                    </label>

                    <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-4">
                      <div className="flex items-start gap-3">
                        <FileText
                          size={18}
                          className="mt-0.5 shrink-0 text-blue-600"
                        />

                        <p className="text-xs leading-6 text-blue-700">
                          سيتم تحليل كل صفحة تلقائياً ومحاولة مطابقة التذكرة مع
                          أحد عملاء الرحلة المحددة.
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-start gap-3 pt-2">
                      <button
                        type="button"
                        onClick={closeBulkUpload}
                        disabled={bulkUploading}
                        className="
                          rounded-xl
                          border
                          border-slate-200
                          bg-white
                          px-5
                          py-2.5
                          text-sm
                          font-bold
                          text-slate-600
                          transition
                          hover:bg-slate-50
                          disabled:opacity-40
                        "
                      >
                        إلغاء
                      </button>

                      <button
                        type="button"
                        onClick={handleBulkTicketUpload}
                        disabled={!bulkFile || bulkUploading}
                        className="
                          inline-flex
                          items-center
                          gap-2
                          rounded-xl
                          bg-blue-600
                          px-5
                          py-2.5
                          text-sm
                          font-bold
                          text-white
                          transition
                          hover:bg-blue-700
                          disabled:cursor-not-allowed
                          disabled:opacity-50
                        "
                      >
                        {bulkUploading && (
                          <Loader2 size={16} className="animate-spin" />
                        )}

                        {bulkUploading ? "جاري المعالجة..." : "معالجة التذاكر"}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    {/* SUCCESS */}

                    <div className="rounded-2xl border border-green-100 bg-green-50 p-5">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 size={25} className="text-green-600" />

                        <div>
                          <p className="text-sm font-bold text-green-800">
                            تمت معالجة ملف PDF بنجاح
                          </p>

                          <p className="mt-1 text-xs text-green-600">
                            تمت معالجة {bulkResult.totalPages || 0} صفحة.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* COUNTERS */}

                    <div className="grid grid-cols-3 gap-3">
                      <div className="rounded-2xl border border-green-100 bg-green-50 p-4 text-center">
                        <CheckCircle2
                          size={20}
                          className="mx-auto text-green-600"
                        />

                        <p className="mt-2 text-2xl font-extrabold text-green-700">
                          {bulkResult.matchedCount || 0}
                        </p>

                        <p className="text-xs font-medium text-green-600">
                          تمت المطابقة
                        </p>
                      </div>

                      <div className="rounded-2xl border border-yellow-100 bg-yellow-50 p-4 text-center">
                        <AlertTriangle
                          size={20}
                          className="mx-auto text-yellow-600"
                        />

                        <p className="mt-2 text-2xl font-extrabold text-yellow-700">
                          {bulkResult.ambiguousCount || 0}
                        </p>

                        <p className="text-xs font-medium text-yellow-600">
                          غير مؤكدة
                        </p>
                      </div>

                      <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-center">
                        <CircleX size={20} className="mx-auto text-red-600" />

                        <p className="mt-2 text-2xl font-extrabold text-red-700">
                          {bulkResult.unmatchedCount || 0}
                        </p>

                        <p className="text-xs font-medium text-red-600">
                          بدون مطابقة
                        </p>
                      </div>
                    </div>

                    {/* ERRORS */}

                    {bulkResult.errorCount > 0 && (
                      <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3">
                        <p className="text-xs font-semibold text-red-700">
                          حدثت أخطاء أثناء معالجة {bulkResult.errorCount} صفحة.
                        </p>
                      </div>
                    )}

                    {/* AMBIGUOUS */}

                    {bulkResult.ambiguous?.length > 0 && (
                      <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-4">
                        <p className="text-sm font-bold text-yellow-800">
                          الصفحات غير المؤكدة
                        </p>

                        <div className="mt-3 max-h-32 space-y-2 overflow-y-auto">
                          {bulkResult.ambiguous.map((item) => (
                            <div
                              key={item.page}
                              className="flex items-center justify-between gap-4 text-xs"
                            >
                              <span className="font-medium text-yellow-800">
                                صفحة {item.page}
                              </span>

                              <span
                                className="max-w-[250px] truncate text-yellow-700"
                                title={item.extractedName || ""}
                              >
                                {item.extractedName || "غير معروف"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* UNMATCHED */}

                    {bulkResult.unmatched?.length > 0 && (
                      <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
                        <p className="text-sm font-bold text-red-800">
                          الصفحات بدون مطابقة
                        </p>

                        <div className="mt-3 max-h-32 space-y-2 overflow-y-auto">
                          {bulkResult.unmatched.map((item) => (
                            <div
                              key={item.page}
                              className="flex items-center justify-between gap-4 text-xs"
                            >
                              <span className="font-medium text-red-800">
                                صفحة {item.page}
                              </span>

                              <span
                                className="max-w-[250px] truncate text-red-700"
                                title={item.extractedName || ""}
                              >
                                {item.extractedName ||
                                  "لم يتم العثور على الاسم"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* MATCHED */}

                    {bulkResult.matched?.length > 0 && (
                      <div className="rounded-2xl border border-green-100 bg-green-50 p-4">
                        <p className="text-sm font-bold text-green-800">
                          التذاكر التي تمت مطابقتها
                        </p>

                        <div className="mt-3 max-h-40 space-y-2 overflow-y-auto">
                          {bulkResult.matched.map((item) => (
                            <div
                              key={`${item.page}-${item.customerId}`}
                              className="flex items-center justify-between gap-4 text-xs"
                            >
                              <span className="font-medium text-green-800">
                                صفحة {item.page}
                              </span>

                              <span
                                className="max-w-[250px] truncate text-green-700"
                                title={item.customerName || ""}
                              >
                                {item.customerName ||
                                  item.extractedName ||
                                  "غير معروف"}
                              </span>

                              <span className="shrink-0 font-semibold text-green-600">
                                {Math.round(Number(item.confidence || 0) * 100)}
                                %
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-start pt-2">
                      <button
                        type="button"
                        onClick={closeBulkUpload}
                        className="
                          rounded-xl
                          bg-slate-900
                          px-5
                          py-2.5
                          text-sm
                          font-bold
                          text-white
                          transition
                          hover:bg-slate-800
                        "
                      >
                        تم
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
