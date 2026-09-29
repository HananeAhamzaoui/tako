import { useEffect, useMemo, useState } from "react";

import {
  Download,
  FileText,
  Loader2,
  Stamp,
  Users,
  CheckCircle2,
  Clock3,
  FolderArchive,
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

export default function Visas() {
  const [selectedTrip, setSelectedTrip] = useState("");

  const [customers, setCustomers] = useState([]);
  const [visas, setVisas] = useState([]);

  const [preview, setPreview] = useState(null);

  const [loading, setLoading] = useState(false);

  const [downloadingId, setDownloadingId] = useState(null);

  const [downloadingAll, setDownloadingAll] = useState(false);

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

      Swal.fire({
        icon: "error",
        title: "حدث خطأ",
        text: error.response?.data?.message || "تعذر تحميل بيانات التأشيرات.",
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
  // DOWNLOAD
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

      Swal.fire({
        icon: "error",
        title: "فشل التحميل",
        text: error.message || "تعذر تحميل ملف التأشيرة.",
      });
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
      Swal.fire({
        icon: "info",
        title: "لا توجد ملفات",
        text: "لا توجد ملفات تأشيرات متاحة للتحميل.",
      });

      return;
    }

    try {
      setDownloadingAll(true);

      const addedFiles = await downloadDocumentsAsZip({
        documents: documentsWithFiles,
        getFileUrl,
        documentType: "visas",
      });

      Swal.fire({
        icon: "success",
        title: "تم إنشاء الملف المضغوط",
        text: `تمت إضافة ${addedFiles} ملف إلى ملف ZIP واحد.`,
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error("DOWNLOAD VISAS ZIP ERROR:", error);

      Swal.fire({
        icon: "error",
        title: "فشل التحميل",
        text:
          error.message === "NO_FILES"
            ? "لا توجد ملفات تأشيرات متاحة."
            : error.message === "NO_FILES_DOWNLOADED"
              ? "تعذر تحميل ملفات التأشيرات."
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
      title: "إزالة بيانات التأشيرة؟",
      text: "سيتم حذف بيانات التأشيرة.",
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

      await api.put(`/visas/${document._id}`, {
        image: "",
        status: "pending",
        note: [],
      });

      await fetchData();

      Swal.fire({
        icon: "success",
        title: "تمت الإزالة",
        text: "تمت إزالة بيانات التأشيرة بنجاح وأصبحت حالتها قيد الانتظار.",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error("CLEAR VISA ERROR:", error.response?.data || error.message);

      Swal.fire({
        icon: "error",
        title: "حدث خطأ",
        text: error.response?.data?.message || "تعذر إزالة بيانات التأشيرة.",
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
    ? canUpdateVisas
    : canCreateVisas;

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
              bg-violet-100/70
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
              bg-indigo-100/60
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
                  from-violet-600
                  to-indigo-600
                  text-white
                  shadow-lg
                  shadow-violet-200
                "
              >
                <Stamp size={27} />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                    التأشيرات
                  </h1>

                  {selectedTrip && (
                    <span
                      className="
                        rounded-full
                        border
                        border-violet-200
                        bg-violet-50
                        px-3
                        py-1
                        text-xs
                        font-bold
                        text-violet-700
                      "
                    >
                      الرحلة محددة
                    </span>
                  )}
                </div>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                  إدارة ملفات التأشيرات ومتابعة حالة كل عميل ضمن الرحلة المحددة.
                </p>
              </div>
            </div>

            {selectedTrip && canReadVisas && (
              <button
                type="button"
                disabled={!visaStats.availableFiles || downloadingAll}
                onClick={downloadAll}
                title="تحميل جميع التأشيرات"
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
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <Stamp size={16} />
            </div>

            <div>
              <p className="text-sm font-bold text-slate-800">اختر الرحلة</p>

              <p className="text-xs text-slate-400">
                حدد الرحلة لعرض العملاء والتأشيرات الخاصة بها.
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
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50 text-violet-300">
              <Stamp size={30} />
            </div>

            <p className="mt-5 text-base font-bold text-slate-700">
              لم يتم اختيار رحلة
            </p>

            <p className="mt-1 max-w-md text-sm text-slate-400">
              اختر رحلة من القائمة أعلاه لعرض العملاء وملفات التأشيرات الخاصة
              بها.
            </p>
          </div>
        ) : !canReadVisas ? (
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
              ليس لديك صلاحية عرض التأشيرات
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
                  {visaStats.customers}
                </p>

                <p className="mt-1 text-xs text-slate-400">إجمالي العملاء</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <Stamp size={19} />
                  </div>

                  <span className="text-[11px] font-bold text-slate-400">
                    مطلوبة
                  </span>
                </div>

                <p className="mt-4 text-2xl font-extrabold text-slate-900">
                  {visaStats.required}
                </p>

                <p className="mt-1 text-xs text-slate-400">تأشيرات مطلوبة</p>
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
                  {visaStats.issued}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  تأشيرات تم إصدارها
                </p>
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
                  {visaStats.pending}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  ملفات قيد الانتظار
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
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <FileText size={19} />
                </div>

                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    ملفات التأشيرات
                  </h2>

                  <p className="mt-1 text-xs text-slate-400">
                    {filteredCustomers.length}{" "}
                    {filteredCustomers.length === 1 ? "عميل" : "عملاء"} في
                    الرحلة الحالية
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-500">
                  {visaStats.availableFiles} ملف متاح
                </span>
              </div>
            </div>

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
