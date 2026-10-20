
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
  Plane,
} from "lucide-react";

import { PDFDocument } from "pdf-lib";

import {
  swalSuccess,
  swalError,
  swalWarning,
  swalInfo,
  swalConfirm,
} from "../../utils/swal";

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

// =====================================================
// COMPONENT
// =====================================================

export default function Tickets() {
  const [selectedTrip, setSelectedTrip] = useState("");

  const [customers, setCustomers] = useState([]);
  const [tickets, setTickets] = useState([]);

  const [preview, setPreview] = useState(null);

  const [loading, setLoading] = useState(false);

  const [downloadingId, setDownloadingId] = useState(null);

  const [downloadingAll, setDownloadingAll] = useState(false);

  const [downloadingAllPdf, setDownloadingAllPdf] = useState(false);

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

      await swalError(
        "حدث خطأ",
        error.response?.data?.message || "تعذر تحميل بيانات التذاكر.",
      );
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
  // DOWNLOAD SINGLE FILE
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

      link.download =
        String(file).split("/").pop() || `ticket_${document._id}`;

      window.document.body.appendChild(link);

      link.click();

      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("DOWNLOAD TICKET ERROR:", error);

      await swalError(
        "فشل التحميل",
        error.message || "تعذر تحميل ملف التذكرة.",
      );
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
      await swalInfo("لا توجد ملفات", "لا توجد تذاكر متاحة للتحميل.");

      return;
    }

    try {
      setDownloadingAll(true);

      const addedFiles = await downloadDocumentsAsZip({
        documents: documentsWithFiles,
        getFileUrl,
        documentType: "tickets",
      });

      await swalSuccess(
        `تم إنشاء الملف المضغوط وإضافة ${addedFiles} تذكرة إلى ملف ZIP واحد.`,
      );
    } catch (error) {
      console.error("DOWNLOAD TICKETS ZIP ERROR:", error);

      await swalError(
        "فشل التحميل",
        error.message === "NO_FILES"
          ? "لا توجد ملفات تذاكر متاحة."
          : error.message === "NO_FILES_DOWNLOADED"
            ? "تعذر تحميل ملفات التذاكر."
            : "تعذر إنشاء ملف ZIP.",
      );
    } finally {
      setDownloadingAll(false);
    }
  };

  // =====================================================
  // DOWNLOAD ALL AS ONE PDF
  // =====================================================

  const downloadAllAsPdf = async () => {
    const documentsWithFiles = filteredTickets.filter(
      (ticket) =>
        ticket?.image ||
        ticket?.file ||
        ticket?.fileUrl ||
        ticket?.url ||
        ticket?.path,
    );

    if (!documentsWithFiles.length) {
      await swalInfo("لا توجد ملفات", "لا توجد تذاكر متاحة للتحميل.");

      return;
    }

    try {
      setDownloadingAllPdf(true);

      const mergedPdf = await PDFDocument.create();

      let addedFiles = 0;
      let skippedFiles = 0;

      for (const ticket of documentsWithFiles) {
        const fileUrl = getFileUrl(ticket);

        if (!fileUrl) {
          skippedFiles++;
          continue;
        }

        try {
          const response = await fetch(fileUrl);

          if (!response.ok) {
            console.warn(
              `Could not download ticket ${ticket._id}:`,
              response.status,
            );

            skippedFiles++;
            continue;
          }

          const fileBytes = await response.arrayBuffer();

          const sourcePdf = await PDFDocument.load(fileBytes);

          const pages = await mergedPdf.copyPages(
            sourcePdf,
            sourcePdf.getPageIndices(),
          );

          pages.forEach((page) => mergedPdf.addPage(page));

          addedFiles++;
        } catch (error) {
          console.warn(
            `Could not merge ticket ${ticket._id}:`,
            error.message,
          );

          skippedFiles++;
        }
      }

      if (!addedFiles || mergedPdf.getPageCount() === 0) {
        throw new Error("NO_FILES_DOWNLOADED");
      }

      const pdfBytes = await mergedPdf.save();

      const blob = new Blob([pdfBytes], {
        type: "application/pdf",
      });

      const url = window.URL.createObjectURL(blob);

      const link = window.document.createElement("a");

      link.href = url;
      link.download = `tickets_${selectedTrip}.pdf`;

      window.document.body.appendChild(link);

      link.click();

      link.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 1000);

      if (skippedFiles > 0) {
        await swalWarning(
          "تم إنشاء ملف PDF جزئياً",
          `تم دمج ${addedFiles} ملفاً، وتعذر دمج ${skippedFiles} ملفاً. تأكد من أن الملفات غير المضافة بصيغة PDF وأن روابطها قابلة للوصول.`,
        );
      } else {
        await swalSuccess(
          `تم دمج ${addedFiles} تذكرة في ملف PDF واحد.`,
        );
      }
    } catch (error) {
      console.error("DOWNLOAD TICKETS PDF ERROR:", error);

      await swalError(
        "فشل التحميل",
        error.message === "NO_FILES_DOWNLOADED"
          ? "تعذر تحميل ملفات PDF صالحة للدمج. تحقق من الملفات المتاحة."
          : "تعذر إنشاء ملف PDF. تحقق من اتصالك وإمكانية الوصول إلى الملفات.",
      );
    } finally {
      setDownloadingAllPdf(false);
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

    const result = await swalConfirm(
      "إزالة بيانات التذكرة؟",
      "سيتم حذف بيانات التذكرة.",
    );

    if (!result.isConfirmed) {
      return;
    }

    try {
      setDeletingId(String(document._id));

      await api.put(`/documents/ticket/${document._id}/clear`);

      await fetchData();

      await swalSuccess("تمت الإزالة");
    } catch (error) {
      console.error(
        "CLEAR TICKET ERROR:",
        error.response?.data || error.message,
      );

      await swalError(
        "حدث خطأ",
        error.response?.data?.message || "تعذر إزالة بيانات التذكرة.",
      );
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
      swalError("ملف غير صالح", "يرجى اختيار ملف PDF.");

      event.target.value = "";

      return;
    }

    setBulkFile(selectedFile);
    setBulkResult(null);
  };

  const handleBulkTicketUpload = async () => {
    if (!selectedTrip) {
      await swalWarning(
        "اختر رحلة",
        "يرجى اختيار رحلة قبل استيراد التذاكر.",
      );

      return;
    }

    if (!bulkFile) {
      await swalWarning(
        "اختر ملف PDF",
        "يرجى اختيار ملف التذاكر PDF.",
      );

      return;
    }

    try {
      setBulkUploading(true);
      setBulkResult(null);

      const formData = new FormData();

      formData.append("file", bulkFile);
      formData.append("tripId", selectedTrip);

      const response = await api.post(
        "/documents/tickets/split",
        formData,
      );

      setBulkResult(response.data);

      await fetchData();
    } catch (error) {
      console.error(
        "BULK TICKET UPLOAD ERROR:",
        error.response?.data || error.message,
      );

      await swalError(
        "فشل الاستيراد",
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "تعذر معالجة ملف التذاكر.",
      );
    } finally {
      setBulkUploading(false);
    }
  };

  // =====================================================
  // DERIVED DISPLAY DATA
  // =====================================================

  const ticketFilesCount = filteredTickets.filter(
    (item) =>
      item?.image ||
      item?.file ||
      item?.fileUrl ||
      item?.url ||
      item?.path,
  ).length;

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div
      dir="rtl"
      className="min-h-full bg-[#F5F7FA] px-4 py-5 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-[1700px] space-y-6">
        {/* =================================================
            HERO
        ================================================= */}

        <section className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-l from-[#245D87] via-[#2E72A8] to-[#4389B8] p-6 text-white shadow-[0_16px_45px_rgba(46,114,168,0.20)] sm:p-8">
          <div className="pointer-events-none absolute -left-16 -top-24 -z-10 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-28 right-[30%] -z-10 h-72 w-72 rounded-full bg-[#D17146]/20 blur-3xl" />
          <div className="pointer-events-none absolute right-16 top-0 -z-10 h-40 w-40 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute right-24 top-8 -z-10 h-24 w-24 rounded-full border border-white/10" />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-white shadow-inner backdrop-blur-sm">
                <TicketIcon size={28} strokeWidth={1.8} />
              </div>

              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">

                  {selectedTrip && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#F5B08E]" />
                      الرحلة محددة
                    </span>
                  )}
                </div>

                <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  تذاكر السفر
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-7 text-blue-50/90">
                  إدارة تذاكر العملاء، وتنزيل الملفات بشكل منفصل أو مجمّع،
                  واستيراد ملف PDF يحتوي على تذاكر الرحلة.
                </p>
              </div>
            </div>

            {selectedTrip && canReadTickets && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!hasTicketFiles || downloadingAll}
                  onClick={downloadAll}
                  title="تحميل جميع التذاكر كملف ZIP"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/70 bg-white px-4 py-3 text-sm font-extrabold text-[#245D87] shadow-lg shadow-slate-900/10 transition duration-200 hover:-translate-y-0.5 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                >
                  {downloadingAll ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <FolderArchive size={18} className="text-[#D17146]" />
                  )}

                  {downloadingAll ? "جاري إنشاء ZIP..." : "تحميل ZIP"}
                </button>

                <button
                  type="button"
                  disabled={!hasTicketFiles || downloadingAllPdf}
                  onClick={downloadAllAsPdf}
                  title="دمج جميع التذاكر في ملف PDF واحد"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/15 px-4 py-3 text-sm font-extrabold text-white backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                >
                  {downloadingAllPdf ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <FileText size={18} />
                  )}

                  {downloadingAllPdf ? "جاري إنشاء PDF..." : "ملف PDF واحد"}
                </button>
              </div>
            )}
          </div>

          <div className="relative mt-7 grid grid-cols-1 gap-3 border-t border-white/15 pt-5 sm:grid-cols-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
                <Plane size={17} />
              </div>
              <div>
                <p className="text-xs font-medium text-blue-100">نطاق العمل</p>
                <p className="mt-0.5 text-sm font-bold">حسب الرحلة</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
                <Users size={17} />
              </div>
              <div>
                <p className="text-xs font-medium text-blue-100">العملاء</p>
                <p className="mt-0.5 text-sm font-bold">
                  {selectedTrip ? ticketStats.customers : "—"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
                <TicketCheck size={17} />
              </div>
              <div>
                <p className="text-xs font-medium text-blue-100">ملفات التذاكر</p>
                <p className="mt-0.5 text-sm font-bold">
                  {selectedTrip && canReadTickets ? ticketFilesCount : "—"}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================
            TRIP SELECT
        ================================================= */}

        <section className="overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
          <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2E72A8]">
              <Plane size={19} />
            </div>

            <div>
              <h2 className="text-sm font-extrabold text-slate-800">
                اختيار الرحلة
              </h2>
              <p className="mt-1 text-xs leading-5 text-slate-400">
                حدد الرحلة لعرض العملاء والتذاكر المرتبطة بها.
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <TripSelect
              tripId={selectedTrip}
              setTripId={setSelectedTrip}
            />
          </div>
        </section>

        {/* =================================================
            NO TRIP / NO PERMISSION
        ================================================= */}

        {!selectedTrip ? (
          <section className="flex min-h-[320px] flex-col items-center justify-center rounded-[26px] border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
            <div className="flex h-[76px] w-[76px] items-center justify-center rounded-[24px] bg-blue-50 text-[#2E72A8]">
              <TicketIcon size={32} strokeWidth={1.6} />
            </div>

            <h2 className="mt-5 text-base font-extrabold text-slate-800">
              لم يتم اختيار رحلة
            </h2>

            <p className="mt-2 max-w-md text-sm leading-7 text-slate-400">
              اختر رحلة من القائمة أعلاه لعرض العملاء والتذاكر الخاصة بها.
            </p>

            <div className="mt-5 flex items-center gap-2 rounded-full bg-orange-50 px-4 py-2 text-xs font-bold text-[#B65D38]">
              <span className="h-2 w-2 rounded-full bg-[#D17146]" />
              اختر رحلة للمتابعة
            </div>
          </section>
        ) : !canReadTickets ? (
          <section className="flex min-h-[320px] flex-col items-center justify-center rounded-[26px] border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <TicketIcon size={29} />
            </div>

            <h2 className="mt-4 text-base font-extrabold text-slate-800">
              الوصول غير متاح
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              ليس لديك صلاحية عرض التذاكر.
            </p>
          </section>
        ) : (
          <>
            {/* =================================================
                STATS
            ================================================= */}

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="group relative overflow-hidden rounded-[24px] border border-slate-200/80 bg-white p-5 shadow-[0_5px_22px_rgba(15,23,42,0.035)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,42,0.07)]">
                <div className="absolute left-0 top-0 h-1 w-full bg-slate-300" />

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-slate-500">
                      إجمالي العملاء
                    </p>
                    <p className="mt-3 text-3xl font-black tracking-tight text-slate-900">
                      {ticketStats.customers}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      العملاء ضمن الرحلة
                    </p>
                  </div>

                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600 transition group-hover:bg-slate-200">
                    <Users size={22} />
                  </div>
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-[24px] border border-blue-100 bg-white p-5 shadow-[0_5px_22px_rgba(15,23,42,0.035)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,42,0.07)]">
                <div className="absolute left-0 top-0 h-1 w-full bg-[#2E72A8]" />

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-slate-500">
                      تذاكر مطلوبة
                    </p>
                    <p className="mt-3 text-3xl font-black tracking-tight text-[#2E72A8]">
                      {ticketStats.required}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      حسب إعدادات العملاء
                    </p>
                  </div>

                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#2E72A8] transition group-hover:bg-blue-100">
                    <TicketCheck size={22} />
                  </div>
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-[24px] border border-emerald-100 bg-white p-5 shadow-[0_5px_22px_rgba(15,23,42,0.035)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,42,0.07)]">
                <div className="absolute left-0 top-0 h-1 w-full bg-emerald-500" />

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-slate-500">
                      ملفات متوفرة
                    </p>
                    <p className="mt-3 text-3xl font-black tracking-tight text-emerald-700">
                      {ticketStats.issued}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      تذاكر تحتوي على ملفات
                    </p>
                  </div>

                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-100">
                    <CheckCircle2 size={22} />
                  </div>
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-[24px] border border-orange-100 bg-white p-5 shadow-[0_5px_22px_rgba(15,23,42,0.035)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,42,0.07)]">
                <div className="absolute left-0 top-0 h-1 w-full bg-[#D17146]" />

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-slate-500">
                      قيد الانتظار
                    </p>
                    <p className="mt-3 text-3xl font-black tracking-tight text-[#C66A40]">
                      {ticketStats.pending}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      التذاكر المتبقية المطلوبة
                    </p>
                  </div>

                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#D17146] transition group-hover:bg-orange-100">
                    <Clock3 size={22} />
                  </div>
                </div>
              </div>
            </section>

            {/* =================================================
                TABLE HEADER
            ================================================= */}

            <section className="overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-[#2E72A8]">
                    <FileText size={21} />
                  </div>

                  <div>
                    <h2 className="text-base font-extrabold text-slate-900">
                      ملفات التذاكر
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-slate-400">
                      عرض وإدارة تذاكر عملاء الرحلة الحالية.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600">
                    <Users size={15} className="text-[#2E72A8]" />
                    {filteredCustomers.length}{" "}
                    {filteredCustomers.length === 1 ? "عميل" : "عملاء"}
                  </span>

                  <span className="inline-flex items-center gap-2 rounded-xl border border-orange-100 bg-orange-50 px-3 py-2 text-xs font-bold text-[#B65D38]">
                    <FileText size={15} />
                    {ticketFilesCount} ملف متاح
                  </span>

                  {canCreateTickets && (
                    <button
                      type="button"
                      onClick={openBulkUpload}
                      disabled={bulkUploading}
                      title="استيراد ملف تذاكر PDF"
                      aria-label="استيراد ملف تذاكر PDF"
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#2E72A8] px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#245D87] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Upload size={16} />
                      استيراد PDF
                    </button>
                  )}
                </div>
              </div>

              <div className="h-px bg-gradient-to-l from-[#2E72A8]/30 via-slate-100 to-[#D17146]/30" />

              <div className="p-3 sm:p-5">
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
              </div>
            </section>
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
          <DocumentPreview
            preview={preview}
            onClose={closePreview}
          />
        )}

        {/* =================================================
            BULK UPLOAD MODAL
        ================================================= */}

        {showBulkUpload && canCreateTickets && (
          <div
            dir="rtl"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          >
            <button
              type="button"
              onClick={closeBulkUpload}
              disabled={bulkUploading}
              className="absolute inset-0 cursor-default"
              aria-label="إغلاق"
            />

            <section className="relative z-10 max-h-[92vh] w-full max-w-2xl overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_25px_100px_rgba(15,23,42,0.25)]">
              {/* MODAL HEADER */}

              <div className="relative overflow-hidden bg-gradient-to-l from-[#245D87] via-[#2E72A8] to-[#4389B8] px-6 py-5 text-white">
                <div className="pointer-events-none absolute -left-8 -top-12 h-36 w-36 rounded-full bg-white/10 blur-xl" />

                <div className="relative flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-white/15">
                      <Upload size={20} />
                    </div>

                    <div>
                      <h2 className="text-lg font-extrabold">
                        استيراد التذاكر
                      </h2>
                      <p className="mt-1 text-xs leading-5 text-blue-100">
                        رفع ملف PDF ومعالجة تذاكر الرحلة المحددة.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={closeBulkUpload}
                    disabled={bulkUploading}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25 disabled:opacity-40"
                    aria-label="إغلاق نافذة الاستيراد"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              <div className="max-h-[calc(92vh-100px)] space-y-5 overflow-y-auto p-5 sm:p-6">
                {!bulkResult ? (
                  <>
                    {/* FILE PICKER */}

                    <label className="group flex cursor-pointer flex-col items-center justify-center rounded-[22px] border-2 border-dashed border-slate-200 bg-slate-50 px-6 py-9 text-center transition hover:border-[#2E72A8]/50 hover:bg-blue-50/50">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-100 bg-white text-[#2E72A8] shadow-sm transition group-hover:scale-105">
                        <Upload size={26} />
                      </div>

                      <p className="mt-4 max-w-full break-all text-sm font-extrabold text-slate-700">
                        {bulkFile ? bulkFile.name : "اختر ملف التذاكر PDF"}
                      </p>

                      <p className="mt-2 text-xs text-slate-400">
                        الصيغة المدعومة: PDF
                      </p>

                      <input
                        type="file"
                        accept="application/pdf"
                        disabled={bulkUploading}
                        onChange={handleBulkFileChange}
                        className="hidden"
                      />
                    </label>

                    <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#2E72A8]">
                          <FileText size={18} />
                        </div>

                        <div>
                          <p className="text-sm font-bold text-[#245D87]">
                            كيف يعمل الاستيراد؟
                          </p>
                          <p className="mt-1 text-xs leading-6 text-blue-700/80">
                            سيتم إرسال ملف PDF إلى الخادم لمحاولة تحليل كل
                            صفحة ومطابقة التذكرة مع أحد عملاء الرحلة المحددة.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap justify-start gap-3 border-t border-slate-100 pt-4">
                      <button
                        type="button"
                        onClick={closeBulkUpload}
                        disabled={bulkUploading}
                        className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                      >
                        إلغاء
                      </button>

                      <button
                        type="button"
                        onClick={handleBulkTicketUpload}
                        disabled={!bulkFile || bulkUploading}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#2E72A8] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#245D87] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {bulkUploading ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <Upload size={16} />
                        )}

                        {bulkUploading ? "جاري المعالجة..." : "معالجة التذاكر"}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    {/* SUCCESS */}

                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                          <CheckCircle2 size={24} />
                        </div>

                        <div>
                          <p className="text-sm font-extrabold text-emerald-800">
                            تمت معالجة ملف PDF
                          </p>
                          <p className="mt-1 text-xs leading-5 text-emerald-700">
                            تمت معالجة {bulkResult.totalPages || 0} صفحة.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* COUNTERS */}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 text-center">
                        <CheckCircle2
                          size={21}
                          className="mx-auto text-emerald-600"
                        />
                        <p className="mt-2 text-2xl font-black text-emerald-700">
                          {bulkResult.matchedCount || 0}
                        </p>
                        <p className="text-xs font-bold text-emerald-700">
                          تمت المطابقة
                        </p>
                      </div>

                      <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4 text-center">
                        <AlertTriangle
                          size={21}
                          className="mx-auto text-amber-600"
                        />
                        <p className="mt-2 text-2xl font-black text-amber-700">
                          {bulkResult.ambiguousCount || 0}
                        </p>
                        <p className="text-xs font-bold text-amber-700">
                          غير مؤكدة
                        </p>
                      </div>

                      <div className="rounded-2xl border border-red-100 bg-red-50/70 p-4 text-center">
                        <CircleX
                          size={21}
                          className="mx-auto text-red-600"
                        />
                        <p className="mt-2 text-2xl font-black text-red-700">
                          {bulkResult.unmatchedCount || 0}
                        </p>
                        <p className="text-xs font-bold text-red-700">
                          بدون مطابقة
                        </p>
                      </div>
                    </div>

                    {/* ERRORS */}

                    {bulkResult.errorCount > 0 && (
                      <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3">
                        <AlertTriangle
                          size={17}
                          className="mt-0.5 shrink-0 text-red-600"
                        />
                        <p className="text-xs font-semibold leading-6 text-red-700">
                          حدثت أخطاء أثناء معالجة {bulkResult.errorCount} صفحة.
                        </p>
                      </div>
                    )}

                    {/* AMBIGUOUS */}

                    {bulkResult.ambiguous?.length > 0 && (
                      <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                        <div className="flex items-center gap-2">
                          <AlertTriangle size={17} className="text-amber-600" />
                          <p className="text-sm font-extrabold text-amber-800">
                            الصفحات غير المؤكدة
                          </p>
                        </div>

                        <div className="mt-3 max-h-36 space-y-2 overflow-y-auto">
                          {bulkResult.ambiguous.map((item) => (
                            <div
                              key={item.page}
                              className="flex items-center justify-between gap-4 rounded-xl border border-amber-100 bg-white/70 px-3 py-2.5 text-xs"
                            >
                              <span className="shrink-0 font-bold text-amber-800">
                                صفحة {item.page}
                              </span>
                              <span
                                className="max-w-[250px] truncate text-left text-amber-700"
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
                      <div className="rounded-2xl border border-red-200 bg-red-50/60 p-4">
                        <div className="flex items-center gap-2">
                          <CircleX size={17} className="text-red-600" />
                          <p className="text-sm font-extrabold text-red-800">
                            الصفحات بدون مطابقة
                          </p>
                        </div>

                        <div className="mt-3 max-h-36 space-y-2 overflow-y-auto">
                          {bulkResult.unmatched.map((item) => (
                            <div
                              key={item.page}
                              className="flex items-center justify-between gap-4 rounded-xl border border-red-100 bg-white/70 px-3 py-2.5 text-xs"
                            >
                              <span className="shrink-0 font-bold text-red-800">
                                صفحة {item.page}
                              </span>
                              <span
                                className="max-w-[250px] truncate text-left text-red-700"
                                title={item.extractedName || ""}
                              >
                                {item.extractedName || "لم يتم العثور على الاسم"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* MATCHED */}

                    {bulkResult.matched?.length > 0 && (
                      <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
                        <div className="flex items-center gap-2">
                          <CheckCircle2
                            size={17}
                            className="text-emerald-600"
                          />
                          <p className="text-sm font-extrabold text-emerald-800">
                            التذاكر التي تمت مطابقتها
                          </p>
                        </div>

                        <div className="mt-3 max-h-44 space-y-2 overflow-y-auto">
                          {bulkResult.matched.map((item) => (
                            <div
                              key={`${item.page}-${item.customerId}`}
                              className="flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-white/80 px-3 py-2.5 text-xs"
                            >
                              <span className="shrink-0 font-bold text-emerald-800">
                                صفحة {item.page}
                              </span>

                              <span
                                className="min-w-0 flex-1 truncate text-left text-emerald-700"
                                title={item.customerName || ""}
                              >
                                {item.customerName ||
                                  item.extractedName ||
                                  "غير معروف"}
                              </span>

                              <span className="shrink-0 rounded-lg bg-emerald-50 px-2 py-1 font-extrabold text-emerald-700">
                                {Math.round(
                                  Number(item.confidence || 0) * 100,
                                )}
                                %
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-start border-t border-slate-100 pt-4">
                      <button
                        type="button"
                        onClick={closeBulkUpload}
                        className="rounded-xl bg-[#2E72A8] px-6 py-2.5 text-sm font-extrabold text-white transition hover:bg-[#245D87]"
                      >
                        تم
                      </button>
                    </div>
                  </>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
