
import { useEffect, useMemo, useState } from "react";
import { PDFDocument } from "pdf-lib";

import {
  Download,
  FileText,
  Loader2,
  Stamp,
  Users,
  CheckCircle2,
  Clock3,
  FolderArchive,
  Plane,
} from "lucide-react";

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

export default function Visas() {
  const [selectedTrip, setSelectedTrip] = useState("");

  const [customers, setCustomers] = useState([]);
  const [visas, setVisas] = useState([]);

  const [preview, setPreview] = useState(null);

  const [loading, setLoading] = useState(false);

  const [downloadingId, setDownloadingId] = useState(null);

  const [downloadingAll, setDownloadingAll] = useState(false);

  // PDF download loading state
  const [downloadingAllPdf, setDownloadingAllPdf] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);

  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [editingDocument, setEditingDocument] = useState(null);

  const [deletingId, setDeletingId] = useState(null);

  // =====================================================
  // PERMISSIONS
  // =====================================================

  const canReadVisas = hasPermission("visas.read");

  const canCreateVisas = hasPermission("visas.create");

  const canUpdateVisas = hasPermission("visas.update");

  const canDeleteVisas = hasPermission("visas.delete");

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

      setCustomers(
        Array.isArray(customersResponse.data) ? customersResponse.data : [],
      );

      setVisas(Array.isArray(visasResponse.data) ? visasResponse.data : []);
    } catch (error) {
      console.error(
        "GET VISA DATA ERROR:",
        error.response?.data || error.message,
      );

      await swalError(
        "حدث خطأ",
        error.response?.data?.message || "تعذر تحميل بيانات التأشيرات.",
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
  // VISAS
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
        visa?.customerId?.accountId?.tripId?._id ||
        visa?.customerId?.accountId?.tripId ||
        "";

      return String(visaTripId) === String(selectedTrip);
    });
  }, [visas, selectedTrip]);

  // =====================================================
  // STATS
  // =====================================================

  const visaStats = useMemo(() => {
    const required = filteredCustomers.filter(
      (customer) => customer?.visaRequired === true,
    ).length;

    const issued = filteredVisas.filter((visa) => Boolean(visa?.image)).length;

    const pending = Math.max(required - issued, 0);

    const availableFiles = filteredVisas.filter((visa) =>
      Boolean(
        visa?.image || visa?.file || visa?.fileUrl || visa?.url || visa?.path,
      ),
    ).length;

    return {
      customers: filteredCustomers.length,
      required,
      issued,
      pending,
      availableFiles,
    };
  }, [filteredCustomers, filteredVisas]);

  // =====================================================
  // FILE URL
  // =====================================================

  const getFileUrl = (document) => {
    if (!document) {
      return "";
    }

    // Keep visa's existing image behavior.
    const file = document.image;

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
      type: "visa",
    });
  };

  const closePreview = () => {
    setPreview(null);
  };

  // =====================================================
  // DOWNLOAD SINGLE FILE
  // =====================================================

  const downloadFile = async (document) => {
    if (!document?._id || !document?.image) {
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

      const file = document.image;

      link.download = String(file).split("/").pop() || `visa_${document._id}`;

      window.document.body.appendChild(link);

      link.click();

      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("DOWNLOAD VISA ERROR:", error);

      await swalError(
        "فشل التحميل",
        error.message || "تعذر تحميل ملف التأشيرة.",
      );
    } finally {
      setDownloadingId(null);
    }
  };

  // =====================================================
  // DOWNLOAD ALL AS ZIP
  // =====================================================

  const downloadAll = async () => {
    const documentsWithFiles = filteredVisas.filter((visa) => visa?.image);

    if (!documentsWithFiles.length) {
      await swalInfo(
        "لا توجد ملفات",
        "لا توجد ملفات تأشيرات متاحة للتحميل.",
      );

      return;
    }

    try {
      setDownloadingAll(true);

      const addedFiles = await downloadDocumentsAsZip({
        documents: documentsWithFiles,
        getFileUrl,
        documentType: "visas",
      });

      await swalSuccess(
        `تم إنشاء الملف المضغوط، وتمت إضافة ${addedFiles} ملف إلى ملف ZIP واحد.`,
      );
    } catch (error) {
      console.error("DOWNLOAD VISAS ZIP ERROR:", error);

      await swalError(
        "فشل التحميل",
        error.message === "NO_FILES"
          ? "لا توجد ملفات تأشيرات متاحة."
          : error.message === "NO_FILES_DOWNLOADED"
            ? "تعذر تحميل ملفات التأشيرات."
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
    const documentsWithFiles = filteredVisas.filter((visa) => visa?.image);

    if (!documentsWithFiles.length) {
      await swalInfo(
        "لا توجد ملفات",
        "لا توجد ملفات تأشيرات متاحة للتحميل.",
      );

      return;
    }

    try {
      setDownloadingAllPdf(true);

      const mergedPdf = await PDFDocument.create();

      let mergedFilesCount = 0;
      let skippedFilesCount = 0;

      for (const visa of documentsWithFiles) {
        const fileUrl = getFileUrl(visa);

        if (!fileUrl) {
          skippedFilesCount++;
          continue;
        }

        try {
          const response = await fetch(fileUrl);

          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }

          const contentType = response.headers.get("content-type") || "";

          // The combined PDF feature only supports actual PDF files.
          if (
            contentType &&
            !contentType.toLowerCase().includes("application/pdf") &&
            !contentType.toLowerCase().includes("application/octet-stream")
          ) {
            throw new Error("الملف ليس بصيغة PDF");
          }

          const fileBytes = await response.arrayBuffer();

          const sourcePdf = await PDFDocument.load(fileBytes);

          const copiedPages = await mergedPdf.copyPages(
            sourcePdf,
            sourcePdf.getPageIndices(),
          );

          copiedPages.forEach((page) => mergedPdf.addPage(page));

          mergedFilesCount++;
        } catch (fileError) {
          skippedFilesCount++;

          console.warn(
            `تعذر دمج ملف التأشيرة ${visa?._id || ""}:`,
            fileError.message,
          );
        }
      }

      if (mergedFilesCount === 0) {
        throw new Error("NO_VALID_PDFS");
      }

      const pdfBytes = await mergedPdf.save();

      const pdfBlob = new Blob([pdfBytes], {
        type: "application/pdf",
      });

      const downloadUrl = window.URL.createObjectURL(pdfBlob);

      const link = window.document.createElement("a");

      link.href = downloadUrl;
      link.download = `visas_${selectedTrip || "trip"}.pdf`;

      window.document.body.appendChild(link);

      link.click();

      link.remove();

      window.URL.revokeObjectURL(downloadUrl);

      if (skippedFilesCount > 0) {
        await swalWarning(
          "تم إنشاء ملف PDF",
          `تم دمج ${mergedFilesCount} ملف PDF بنجاح. تم تخطي ${skippedFilesCount} ملف، إما لأنه ليس PDF أو تعذر الوصول إليه.`,
        );
      } else {
        await swalSuccess(
          "تم إنشاء ملف PDF",
          `تم دمج ${mergedFilesCount} ملف PDF في ملف واحد بنجاح.`,
        );
      }
    } catch (error) {
      console.error("DOWNLOAD VISAS PDF ERROR:", error);

      await swalError(
        "فشل إنشاء PDF",
        error.message === "NO_VALID_PDFS"
          ? "لم يتم العثور على ملفات PDF صالحة للدمج. تأكد أن الملفات بصيغة PDF وأن روابطها متاحة."
          : "تعذر دمج ملفات التأشيرات في ملف PDF واحد. تحقق من اتصالك بالإنترنت وإمكانية الوصول إلى الملفات.",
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
      "إزالة بيانات التأشيرة؟",
      "سيتم حذف بيانات التأشيرة.",
    );

    if (!result.isConfirmed) {
      return;
    }

    try {
      setDeletingId(String(document._id));

      await api.put(`/documents/visa/${document._id}/clear`);

      await fetchData();

      await swalSuccess("تمت الإزالة");
    } catch (error) {
      console.error(
        "CLEAR VISA ERROR:",
        error.response?.data || error.message,
      );

      await swalError(
        "حدث خطأ",
        error.response?.data?.message || "تعذر إزالة بيانات التأشيرة.",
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
    ? canUpdateVisas
    : canCreateVisas;

  // =====================================================
  // DERIVED DISPLAY DATA
  // =====================================================

  const visaFilesCount = filteredVisas.filter(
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
                <Stamp size={28} strokeWidth={1.8} />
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
                  إدارة التأشيرات
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-7 text-blue-50/90">
                  إدارة ملفات تأشيرات العملاء، ومتابعة التأشيرات المطلوبة
                  والمكتملة، وتنزيل الملفات بشكل منفصل أو مجمّع.
                </p>
              </div>
            </div>

            {selectedTrip && canReadVisas && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={
                    !visaStats.availableFiles ||
                    downloadingAll ||
                    downloadingAllPdf
                  }
                  onClick={downloadAll}
                  title="تحميل جميع التأشيرات في ملف ZIP"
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
                  disabled={
                    !visaStats.availableFiles ||
                    downloadingAll ||
                    downloadingAllPdf
                  }
                  onClick={downloadAllAsPdf}
                  title="دمج ملفات التأشيرات بصيغة PDF في ملف واحد"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/15 px-4 py-3 text-sm font-extrabold text-white backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                >
                  {downloadingAllPdf ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <FileText size={18} />
                  )}

                  {downloadingAllPdf
                    ? "جاري إنشاء PDF..."
                    : "ملف PDF واحد"}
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
                <p className="text-xs font-medium text-blue-100">
                  نطاق العمل
                </p>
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
                  {selectedTrip ? visaStats.customers : "—"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
                <Stamp size={17} />
              </div>
              <div>
                <p className="text-xs font-medium text-blue-100">
                  ملفات التأشيرات
                </p>
                <p className="mt-0.5 text-sm font-bold">
                  {selectedTrip && canReadVisas ? visaFilesCount : "—"}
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
                حدد الرحلة لعرض العملاء وملفات التأشيرات المرتبطة بها.
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <TripSelect tripId={selectedTrip} setTripId={setSelectedTrip} />
          </div>
        </section>

        {/* =================================================
            NO TRIP / NO PERMISSION
        ================================================= */}

        {!selectedTrip ? (
          <section className="flex min-h-[320px] flex-col items-center justify-center rounded-[26px] border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
            <div className="flex h-[76px] w-[76px] items-center justify-center rounded-[24px] bg-blue-50 text-[#2E72A8]">
              <Stamp size={32} strokeWidth={1.6} />
            </div>

            <h2 className="mt-5 text-base font-extrabold text-slate-800">
              لم يتم اختيار رحلة
            </h2>

            <p className="mt-2 max-w-md text-sm leading-7 text-slate-400">
              اختر رحلة من القائمة أعلاه لعرض العملاء وملفات التأشيرات الخاصة
              بها.
            </p>

            <div className="mt-5 flex items-center gap-2 rounded-full bg-orange-50 px-4 py-2 text-xs font-bold text-[#B65D38]">
              <span className="h-2 w-2 rounded-full bg-[#D17146]" />
              اختر رحلة للمتابعة
            </div>
          </section>
        ) : !canReadVisas ? (
          <section className="flex min-h-[320px] flex-col items-center justify-center rounded-[26px] border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <Stamp size={29} />
            </div>

            <h2 className="mt-4 text-base font-extrabold text-slate-800">
              الوصول غير متاح
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              ليس لديك صلاحية عرض التأشيرات.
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
                      {visaStats.customers}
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
                      تأشيرات مطلوبة
                    </p>
                    <p className="mt-3 text-3xl font-black tracking-tight text-[#2E72A8]">
                      {visaStats.required}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      حسب إعدادات العملاء
                    </p>
                  </div>

                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#2E72A8] transition group-hover:bg-blue-100">
                    <Stamp size={22} />
                  </div>
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-[24px] border border-emerald-100 bg-white p-5 shadow-[0_5px_22px_rgba(15,23,42,0.035)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,42,0.07)]">
                <div className="absolute left-0 top-0 h-1 w-full bg-emerald-500" />

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-slate-500">
                      تأشيرات مكتملة
                    </p>
                    <p className="mt-3 text-3xl font-black tracking-tight text-emerald-700">
                      {visaStats.issued}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      تأشيرات تحتوي على صورة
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
                      {visaStats.pending}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      التأشيرات المطلوبة المتبقية
                    </p>
                  </div>

                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#D17146] transition group-hover:bg-orange-100">
                    <Clock3 size={22} />
                  </div>
                </div>
              </div>
            </section>

            {/* =================================================
                TABLE HEADER + DOCUMENT TABLE
            ================================================= */}

            <section className="overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-[#2E72A8]">
                    <FileText size={21} />
                  </div>

                  <div>
                    <h2 className="text-base font-extrabold text-slate-900">
                      ملفات التأشيرات
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-slate-400">
                      عرض وإدارة تأشيرات عملاء الرحلة الحالية.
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
                    {visaFilesCount} ملف متاح
                  </span>
                </div>
              </div>

              <div className="h-px bg-gradient-to-l from-[#2E72A8]/30 via-slate-100 to-[#D17146]/30" />

              <div className="p-3 sm:p-5">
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
                  onPreview={openPreview}
                  canRead={canReadVisas}
                  canCreate={canCreateVisas}
                  canUpdate={canUpdateVisas}
                  canDelete={canDeleteVisas}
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
            type="visa"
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

        {preview && canReadVisas && (
          <DocumentPreview preview={preview} onClose={closePreview} />
        )}
      </div>
    </div>
  );
}
