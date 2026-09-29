import { useEffect, useMemo, useState } from "react";

import {
  Download,
  FileText,
  Loader2,
  ShieldCheck,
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

export default function Passports() {
  const [selectedTrip, setSelectedTrip] = useState("");

  const [customers, setCustomers] = useState([]);
  const [passports, setPassports] = useState([]);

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

  const canReadPassports = hasPermission("passports.read");

  const canCreatePassports = hasPermission("passports.create");

  const canUpdatePassports = hasPermission("passports.update");

  const canDeletePassports = hasPermission("passports.delete");

  // =====================================================
  // FETCH
  // =====================================================

  const fetchData = async () => {
    try {
      setLoading(true);

      const [customersResponse, passportsResponse] = await Promise.all([
        api.get("/customers"),
        api.get("/passports"),
      ]);

      setCustomers(
        Array.isArray(customersResponse.data) ? customersResponse.data : [],
      );

      setPassports(
        Array.isArray(passportsResponse.data) ? passportsResponse.data : [],
      );
    } catch (error) {
      console.error(
        "GET PASSPORT DATA ERROR:",
        error.response?.data || error.message,
      );

      Swal.fire({
        icon: "error",
        title: "حدث خطأ",
        text:
          error.response?.data?.message || "تعذر تحميل بيانات جوازات السفر.",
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
  // PASSPORTS
  // =====================================================

  const filteredPassports = useMemo(() => {
    if (!selectedTrip) {
      return [];
    }

    return passports.filter((passport) => {
      const passportTripId =
        passport?.tripId?._id ||
        passport?.tripId ||
        passport?.customerId?.tripId?._id ||
        passport?.customerId?.tripId ||
        passport?.customerId?.accountId?.tripId?._id ||
        passport?.customerId?.accountId?.tripId ||
        "";

      return String(passportTripId) === String(selectedTrip);
    });
  }, [passports, selectedTrip]);

  // =====================================================
  // STATS
  // =====================================================

  const passportStats = useMemo(() => {
    const issued = filteredPassports.filter((passport) =>
      Boolean(
        passport?.image ||
        passport?.file ||
        passport?.fileUrl ||
        passport?.url ||
        passport?.path,
      ),
    ).length;

    const pending = filteredCustomers.filter((customer) => {
      const passport = customer?.passportId;

      if (!passport) {
        return false;
      }

      const hasFile = Boolean(
        passport?.image ||
        passport?.file ||
        passport?.fileUrl ||
        passport?.url ||
        passport?.path,
      );

      return !hasFile;
    }).length;

    return {
      customers: filteredCustomers.length,
      issued,
      pending,
    };
  }, [filteredCustomers, filteredPassports]);

  const hasPassportFiles = filteredPassports.some(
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
      type: "passport",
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

      link.download =
        String(file).split("/").pop() || `passport_${document._id}`;

      window.document.body.appendChild(link);

      link.click();

      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("DOWNLOAD PASSPORT ERROR:", error);

      Swal.fire({
        icon: "error",
        title: "فشل التحميل",
        text: error.message || "تعذر تحميل ملف جواز السفر.",
      });
    } finally {
      setDownloadingId(null);
    }
  };

  // =====================================================
  // DOWNLOAD ALL AS ZIP
  // =====================================================

  const downloadAll = async () => {
    const documentsWithFiles = filteredPassports.filter(
      (passport) =>
        passport?.image ||
        passport?.file ||
        passport?.fileUrl ||
        passport?.url ||
        passport?.path,
    );

    if (!documentsWithFiles.length) {
      Swal.fire({
        icon: "info",
        title: "لا توجد ملفات",
        text: "لا توجد ملفات جوازات سفر متاحة للتحميل.",
      });

      return;
    }

    try {
      setDownloadingAll(true);

      const addedFiles = await downloadDocumentsAsZip({
        documents: documentsWithFiles,
        getFileUrl,
        documentType: "passports",
      });

      Swal.fire({
        icon: "success",
        title: "تم إنشاء الملف المضغوط",
        text: `تمت إضافة ${addedFiles} جواز سفر إلى ملف ZIP واحد.`,
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error("DOWNLOAD PASSPORTS ZIP ERROR:", error);

      Swal.fire({
        icon: "error",
        title: "فشل التحميل",
        text:
          error.message === "NO_FILES"
            ? "لا توجد ملفات جوازات سفر متاحة."
            : error.message === "NO_FILES_DOWNLOADED"
              ? "تعذر تحميل ملفات جوازات السفر."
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
      title: "إزالة بيانات جواز السفر؟",
      text: "سيتم حذف بيانات جواز السفر.",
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

      await api.put(`/passports/${document._id}`, {
        passportNumber: "",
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
        text: "تمت إزالة بيانات جواز السفر بنجاح.",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error(
        "CLEAR PASSPORT ERROR:",
        error.response?.data || error.message,
      );

      Swal.fire({
        icon: "error",
        title: "حدث خطأ",
        text: error.response?.data?.message || "تعذر إزالة بيانات جواز السفر.",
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
    ? canUpdatePassports
    : canCreatePassports;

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
              bg-emerald-100/70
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
                  from-emerald-600
                  to-teal-600
                  text-white
                  shadow-lg
                  shadow-emerald-200
                "
              >
                <ShieldCheck size={27} />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                    جوازات السفر
                  </h1>

                  {selectedTrip && (
                    <span
                      className="
                        rounded-full
                        border
                        border-emerald-200
                        bg-emerald-50
                        px-3
                        py-1
                        text-xs
                        font-bold
                        text-emerald-700
                      "
                    >
                      الرحلة محددة
                    </span>
                  )}
                </div>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                  إدارة ملفات جوازات السفر ومتابعة حالة كل عميل ضمن الرحلة
                  المحددة.
                </p>
              </div>
            </div>

            {selectedTrip && canReadPassports && (
              <button
                type="button"
                disabled={!hasPassportFiles || downloadingAll}
                onClick={downloadAll}
                title="تحميل جميع جوازات السفر"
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
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck size={16} />
            </div>

            <div>
              <p className="text-sm font-bold text-slate-800">اختر الرحلة</p>

              <p className="text-xs text-slate-400">
                حدد الرحلة لعرض العملاء وجوازات السفر الخاصة بها.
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
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-300">
              <ShieldCheck size={30} />
            </div>

            <p className="mt-5 text-base font-bold text-slate-700">
              لم يتم اختيار رحلة
            </p>

            <p className="mt-1 max-w-md text-sm text-slate-400">
              اختر رحلة من القائمة أعلاه لعرض العملاء وجوازات السفر الخاصة بها.
            </p>
          </div>
        ) : !canReadPassports ? (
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
              ليس لديك صلاحية عرض جوازات السفر
            </p>
          </div>
        ) : (
          <>
            {/* =================================================
                STATS
            ================================================= */}

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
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
                  {passportStats.customers}
                </p>

                <p className="mt-1 text-xs text-slate-400">إجمالي العملاء</p>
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
                  {passportStats.issued}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  جوازات بملفات متوفرة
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
                  {passportStats.pending}
                </p>

                <p className="mt-1 text-xs text-slate-400">جوازات بدون ملف</p>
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
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <FileText size={19} />
                </div>

                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    ملفات جوازات السفر
                  </h2>

                  <p className="mt-1 text-xs text-slate-400">
                    {filteredCustomers.length}{" "}
                    {filteredCustomers.length === 1 ? "عميل" : "عملاء"} في
                    الرحلة الحالية
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-500">
                {
                  filteredPassports.filter(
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
            </div>

            <DocumentTable
              customers={filteredCustomers}
              documents={filteredPassports}
              loading={loading}
              documentType="Passport"
              documentKey="passportId"
              onDownload={downloadFile}
              downloadingId={downloadingId}
              onAdd={handleAdd}
              onEdit={handleEdit}
              onDelete={handleDelete}
              deletingId={deletingId}
              onPreview={openPreview}
              canRead={canReadPassports}
              canCreate={canCreatePassports}
              canUpdate={canUpdatePassports}
              canDelete={canDeletePassports}
            />
          </>
        )}

        {/* =================================================
            ADD / EDIT MODAL
        ================================================= */}

        {showAddModal && selectedTrip && canOpenDocumentModal && (
          <AddDocumentModal
            type="passport"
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

        {preview && canReadPassports && (
          <DocumentPreview preview={preview} onClose={closePreview} />
        )}
      </div>
    </div>
  );
}
