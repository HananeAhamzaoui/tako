
import { useEffect, useMemo, useState } from "react";

import {
  FileText,
  Loader2,
  ShieldCheck,
  Users,
  CheckCircle2,
  Clock3,
  FolderArchive,
  Plane,
  ArrowDownToLine,
} from "lucide-react";

import api from "../../api";

import DocumentTable from "../../components/documents/DocumentTable";
import AddDocumentModal from "../../components/documents/AddDocumentModal";
import DocumentPreview from "../../components/customers/DocumentPreview";
import TripSelect from "../../components/TripSelect";

import { downloadDocumentsAsZip } from "../../utils/downloadDocumentsAsZip";

import {
  getCustomerPermissions,
} from "../../components/customers/hooks/customer/customerHelpers";

import {
  swalSuccess,
  swalError,
  swalWarning,
  swalInfo,
  swalConfirm,
} from "../../utils/swal";

// =====================================================
// CURRENT USER
// =====================================================

const user = (() => {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
})();

// =====================================================
// PERMISSIONS
// =====================================================

const permissions = Array.isArray(user?.permissions)
  ? user.permissions
  : Array.isArray(user?.role?.permissions)
    ? user.role.permissions
    : [];

const hasPermission = (key) =>
  permissions.some((item) =>
    typeof item === "string"
      ? item === key
      : item?.key === key,
  );

// =====================================================
// PASSPORT HELPERS
// =====================================================

const getPassportFile = (passport) => {
  if (!passport) {
    return "";
  }

  return (
    passport.image ||
    passport.file ||
    passport.fileUrl ||
    passport.url ||
    passport.path ||
    ""
  );
};

const getPassportNumber = (passport) => {
  if (!passport) {
    return "";
  }

  return String(
    passport.number ||
    passport.passportNumber ||
    passport.passportNo ||
    passport.passportNum ||
    passport.passport_number ||
    "",
  ).trim();
};

// =====================================================
// PASSPORT 3/3
// =====================================================

const getPassportCompletion = (passport) => {
  if (!passport) {
    return {
      number: false,
      expiry: false,
      file: false,
      count: 0,
      total: 3,
      complete: false,
    };
  }

  const number = Boolean(getPassportNumber(passport));
  const expiry = Boolean(String(passport.expiryDate || "").trim());
  const file = Boolean(getPassportFile(passport));

  const count = [number, expiry, file].filter(Boolean).length;

  return {
    number,
    expiry,
    file,
    count,
    total: 3,
    complete: count === 3,
  };
};

// =====================================================
// PASSPORT EXPIRY STATUS
// =====================================================

const getPassportExpiryStatus = (expiryDate) => {
  if (!expiryDate) {
    return {
      type: "none",
      className: "text-slate-400",
      message: "",
    };
  }

  const raw = String(expiryDate).slice(0, 10);
  const expiry = new Date(`${raw}T23:59:59`);

  if (Number.isNaN(expiry.getTime())) {
    return {
      type: "none",
      className: "text-slate-400",
      message: "تاريخ انتهاء جواز السفر غير صحيح",
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffMs = expiry.getTime() - today.getTime();
  const daysRemaining = Math.ceil(diffMs / 86400000);

  if (daysRemaining <= 0) {
    return {
      type: "red",
      className: "text-red-600 font-semibold",
      message:
        daysRemaining < 0
          ? `جواز السفر منتهي منذ ${Math.abs(daysRemaining)} يوم`
          : "جواز السفر ينتهي اليوم",
    };
  }

  const sixMonthsLater = new Date(today);
  sixMonthsLater.setMonth(sixMonthsLater.getMonth() + 6);

  if (expiry.getTime() < sixMonthsLater.getTime()) {
    return {
      type: "red",
      className: "text-red-600 font-semibold",
      message: "تنبيه: جواز السفر سينتهي خلال أقل من 6 أشهر",
    };
  }

  const oneYearLater = new Date(today);
  oneYearLater.setFullYear(oneYearLater.getFullYear() + 1);

  if (expiry.getTime() < oneYearLater.getTime()) {
    return {
      type: "yellow",
      className: "text-yellow-600 font-semibold",
      message: "جواز السفر ساري، لكن تنتهي صلاحيته خلال أقل من سنة",
    };
  }

  return {
    type: "green",
    className: "text-green-600 font-semibold",
    message: "جواز السفر ساري",
  };
};

// =====================================================
// FORMAT DATE
// =====================================================

const formatPassportDate = (value) => {
  if (!value) {
    return "—";
  }

  const raw = String(value).slice(0, 10);
  const parts = raw.split("-");

  if (parts.length !== 3) {
    return raw;
  }

  return `${parts[2]} /${parts[1]}/${parts[0]}`;
};

// =====================================================
// COMPONENT
// =====================================================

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

  // =====================================================
  // MODAL MODE
  // =====================================================

  const [documentMode, setDocumentMode] = useState("add");
  const [deletingId, setDeletingId] = useState(null);

  // =====================================================
  // BASE PASSPORT PERMISSIONS
  // =====================================================

  const canReadPassports = hasPermission("passports.read");
  const canCreatePassports = hasPermission("passports.create");
  const canUpdatePassports = hasPermission("passports.update");
  const canDeletePassports = hasPermission("passports.delete");

  // =====================================================
  // PASSPORT PERMISSIONS PER CUSTOMER
  // =====================================================

  const getPassportPermissions = (customer) => {
    const customerPermissions = getCustomerPermissions(customer);

    const canManageCustomer =
      customerPermissions.isOwner ||
      hasPermission("customers.updateAny");

    const canDeleteCustomer =
      customerPermissions.isOwner ||
      hasPermission("customers.deleteAny");

    return {
      canCreate: canCreatePassports && canManageCustomer,
      canUpdate: canUpdatePassports && canManageCustomer,
      canDelete: canDeletePassports && canDeleteCustomer,
    };
  };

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
        Array.isArray(customersResponse.data)
          ? customersResponse.data
          : [],
      );

      setPassports(
        Array.isArray(passportsResponse.data)
          ? passportsResponse.data
          : [],
      );
    } catch (error) {
      console.error(
        "GET PASSPORT DATA ERROR:",
        error.response?.data || error.message,
      );

      await swalError(
        "حدث خطأ",
        error.response?.data?.message ||
        "تعذر تحميل بيانات جوازات السفر.",
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // INITIAL FETCH
  // =====================================================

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
  // GET PASSPORT FOR CUSTOMER
  // =====================================================

  const getCustomerPassport = (customer) => {
    if (!customer) {
      return null;
    }

    if (
      customer.passportId &&
      typeof customer.passportId === "object"
    ) {
      return customer.passportId;
    }

    const customerId = String(customer._id || "");

    return (
      filteredPassports.find((passport) => {
        const passportCustomerId =
          typeof passport?.customerId === "object"
            ? passport.customerId?._id ||
            passport.customerId?.id ||
            ""
            : passport?.customerId || "";

        return String(passportCustomerId) === customerId;
      }) || null
    );
  };

  // =====================================================
  // STATS
  // =====================================================

  const passportStats = useMemo(() => {
    let issued = 0;
    let pending = 0;

    filteredCustomers.forEach((customer) => {
      const passport = getCustomerPassport(customer);

      if (!passport) {
        return;
      }

      const completion = getPassportCompletion(passport);

      if (completion.complete) {
        issued += 1;
      } else {
        pending += 1;
      }
    });

    return {
      customers: filteredCustomers.length,
      issued,
      pending,
    };
  }, [filteredCustomers, filteredPassports]);

  // =====================================================
  // HAS PASSPORT FILES
  // =====================================================

  const hasPassportFiles = filteredPassports.some((item) =>
    Boolean(getPassportFile(item)),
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
        String(file).split("/").pop() ||
        `passport_${document._id}`;

      window.document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("DOWNLOAD PASSPORT ERROR:", error);

      await swalError(
        "فشل التحميل",
        error.message || "تعذر تحميل ملف جواز السفر.",
      );
    } finally {
      setDownloadingId(null);
    }
  };

  // =====================================================
  // DOWNLOAD ALL AS ZIP
  // =====================================================

  const downloadAll = async () => {
    const documentsWithFiles = filteredPassports.filter((passport) =>
      Boolean(getPassportFile(passport)),
    );

    if (!documentsWithFiles.length) {
      await swalInfo(
        "لا توجد ملفات",
        "لا توجد ملفات جوازات سفر متاحة للتحميل.",
      );

      return;
    }

    try {
      setDownloadingAll(true);

      await downloadDocumentsAsZip({
        documents: documentsWithFiles,
        getFileUrl,
        documentType: "passports",
      });

      await swalSuccess("تم إنشاء الملف المضغوط");
    } catch (error) {
      console.error("DOWNLOAD PASSPORTS ZIP ERROR:", error);

      await swalError(
        "فشل التحميل",
        error.message === "NO_FILES"
          ? "لا توجد ملفات جوازات سفر متاحة."
          : error.message === "NO_FILES_DOWNLOADED"
            ? "تعذر تحميل ملفات جوازات السفر."
            : "تعذر إنشاء ملف ZIP.",
      );
    } finally {
      setDownloadingAll(false);
    }
  };

  // =====================================================
  // ADD / COMPLETE
  // =====================================================

  const handleAdd = (customer, document) => {
    if (!customer) {
      return;
    }

    const rowPermissions = getPassportPermissions(customer);

    if (!rowPermissions.canCreate) {
      swalError(
        "غير مسموح",
        "ليس لديك صلاحية إضافة جواز السفر لهذا العميل.",
      );

      return;
    }

    const completion = getPassportCompletion(document);

    if (document && completion.complete) {
      swalInfo(
        "جواز السفر مكتمل",
        "جواز السفر مكتمل بالفعل. استخدم التعديل.",
      );

      return;
    }

    setDocumentMode("add");
    setSelectedCustomer(customer);
    setEditingDocument(document || null);
    setShowAddModal(true);
  };

  // =====================================================
  // EDIT
  // =====================================================

  const handleEdit = (customer, document) => {
    if (!customer || !document?._id) {
      return;
    }

    const completion = getPassportCompletion(document);

    if (!completion.complete) {
      swalWarning(
        "بيانات غير مكتملة",
        `لا يمكن تعديل جواز السفر قبل إكمال جميع البيانات (${completion.count} / 3).`,
      );

      return;
    }

    const rowPermissions = getPassportPermissions(customer);

    if (!rowPermissions.canUpdate) {
      swalError(
        "غير مسموح",
        "ليس لديك صلاحية تعديل جواز السفر لهذا العميل.",
      );

      return;
    }

    setDocumentMode("edit");
    setSelectedCustomer(customer);
    setEditingDocument(document);
    setShowAddModal(true);
  };

  // =====================================================
  // CLEAR PASSPORT FILE
  // =====================================================

  const handleDelete = async (document) => {
    if (!document?._id) {
      return;
    }

    const documentCustomerId =
      typeof document.customerId === "object"
        ? document.customerId?._id ||
        document.customerId?.id ||
        ""
        : document.customerId || "";

    const customer =
      customers.find(
        (item) =>
          String(item?._id || "") === String(documentCustomerId),
      ) || null;

    if (!customer) {
      await swalError(
        "غير مسموح",
        "تعذر تحديد صاحب العميل.",
      );

      return;
    }

    const rowPermissions = getPassportPermissions(customer);

    if (!rowPermissions.canDelete) {
      await swalError(
        "غير مسموح",
        "ليس لديك صلاحية حذف جواز السفر لهذا العميل.",
      );

      return;
    }

    const passportFile = getPassportFile(document);

    if (!passportFile) {
      await swalInfo(
        "لا يوجد ملف",
        "لا يوجد ملف جواز سفر لإزالته.",
      );

      return;
    }

    const result = await swalConfirm(
      "إزالة ملف جواز السفر؟",
      "سيتم حذف ملف جواز السفر وتغيير حالته إلى قيد الانتظار.",
    );

    if (!result.isConfirmed) {
      return;
    }

    try {
      setDeletingId(String(document._id));

      await api.put(`/documents/passport/${document._id}/clear`);

      await fetchData();

      await swalSuccess("تمت إزالة ملف جواز السفر");
    } catch (error) {
      console.error(
        "CLEAR PASSPORT ERROR:",
        error.response?.data || error.message,
      );

      await swalError(
        "حدث خطأ",
        error.response?.data?.message ||
        "تعذر إزالة ملف جواز السفر.",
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
    setDocumentMode("add");
  };

  // =====================================================
  // MODAL PERMISSION
  // =====================================================

  const selectedCustomerPermissions = selectedCustomer
    ? getPassportPermissions(selectedCustomer)
    : {
      canCreate: false,
      canUpdate: false,
      canDelete: false,
    };

  const canOpenDocumentModal =
    documentMode === "edit"
      ? selectedCustomerPermissions.canUpdate
      : selectedCustomerPermissions.canCreate;

  // =====================================================
  // DERIVED DISPLAY DATA
  // =====================================================

  const passportFilesCount = filteredPassports.filter((item) =>
    Boolean(getPassportFile(item)),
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
                <ShieldCheck size={28} strokeWidth={1.8} />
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
                  جوازات السفر
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-7 text-blue-50/90">
                  إدارة ملفات جوازات السفر، ومتابعة اكتمال بيانات العملاء
                  وصلاحية الوثائق ضمن الرحلة المحددة.
                </p>
              </div>
            </div>

            {selectedTrip && canReadPassports && (
              <button
                type="button"
                disabled={!hasPassportFiles || downloadingAll}
                onClick={downloadAll}
                title="تحميل جميع جوازات السفر"
                className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-2xl border border-white/70 bg-white px-5 py-3 text-sm font-extrabold text-[#245D87] shadow-lg shadow-slate-900/10 transition duration-200 hover:-translate-y-0.5 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
              >
                {downloadingAll ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <FolderArchive size={18} className="text-[#D17146]" />
                )}

                {downloadingAll ? "جاري إنشاء ZIP..." : "تحميل الكل ZIP"}
              </button>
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
                  {selectedTrip ? passportStats.customers : "—"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
                <FileText size={17} />
              </div>
              <div>
                <p className="text-xs font-medium text-blue-100">الملفات المتاحة</p>
                <p className="mt-0.5 text-sm font-bold">
                  {selectedTrip && canReadPassports ? passportFilesCount : "—"}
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
                حدد الرحلة لعرض العملاء وجوازات السفر المرتبطة بها.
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
            NO TRIP
        ================================================= */}

        {!selectedTrip ? (
          <section className="flex min-h-[320px] flex-col items-center justify-center rounded-[26px] border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
            <div className="flex h-[76px] w-[76px] items-center justify-center rounded-[24px] bg-blue-50 text-[#2E72A8]">
              <Plane size={32} strokeWidth={1.6} />
            </div>

            <h2 className="mt-5 text-base font-extrabold text-slate-800">
              لم يتم اختيار رحلة
            </h2>

            <p className="mt-2 max-w-md text-sm leading-7 text-slate-400">
              اختر رحلة من القائمة أعلاه لعرض العملاء وجوازات السفر الخاصة
              بها.
            </p>

            <div className="mt-5 flex items-center gap-2 rounded-full bg-orange-50 px-4 py-2 text-xs font-bold text-[#B65D38]">
              <span className="h-2 w-2 rounded-full bg-[#D17146]" />
              اختر رحلة للمتابعة
            </div>
          </section>
        ) : !canReadPassports ? (
          <section className="flex min-h-[320px] flex-col items-center justify-center rounded-[26px] border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <ShieldCheck size={29} />
            </div>

            <h2 className="mt-4 text-base font-extrabold text-slate-800">
              الوصول غير متاح
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              ليس لديك صلاحية عرض جوازات السفر.
            </p>
          </section>
        ) : (
          <>
            {/* =================================================
                STATS
            ================================================= */}

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {/* CUSTOMERS */}
              <div className="group relative overflow-hidden rounded-[24px] border border-slate-200/80 bg-white p-5 shadow-[0_5px_22px_rgba(15,23,42,0.035)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,42,0.07)]">
                <div className="absolute left-0 top-0 h-1 w-full bg-slate-300" />

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-slate-500">
                      إجمالي العملاء
                    </p>
                    <p className="mt-3 text-3xl font-black tracking-tight text-slate-900">
                      {passportStats.customers}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      العملاء ضمن الرحلة الحالية
                    </p>
                  </div>

                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600 transition group-hover:bg-slate-200">
                    <Users size={22} />
                  </div>
                </div>
              </div>

              {/* ISSUED */}
              <div className="group relative overflow-hidden rounded-[24px] border border-emerald-100 bg-white p-5 shadow-[0_5px_22px_rgba(15,23,42,0.035)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,42,0.07)]">
                <div className="absolute left-0 top-0 h-1 w-full bg-emerald-500" />

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-slate-500">
                      جوازات مكتملة
                    </p>
                    <p className="mt-3 text-3xl font-black tracking-tight text-emerald-700">
                      {passportStats.issued}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      الرقم والموعد والملف متوفرون
                    </p>
                  </div>

                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-100">
                    <CheckCircle2 size={22} />
                  </div>
                </div>
              </div>

              {/* PENDING */}
              <div className="group relative overflow-hidden rounded-[24px] border border-orange-100 bg-white p-5 shadow-[0_5px_22px_rgba(15,23,42,0.035)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,42,0.07)] sm:col-span-2 xl:col-span-1">
                <div className="absolute left-0 top-0 h-1 w-full bg-[#D17146]" />

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-slate-500">
                      قيد الانتظار
                    </p>
                    <p className="mt-3 text-3xl font-black tracking-tight text-[#C66A40]">
                      {passportStats.pending}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      جوازات تحتاج إلى استكمال البيانات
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
                      ملفات جوازات السفر
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-slate-400">
                      عرض وإدارة بيانات جوازات سفر عملاء الرحلة.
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
                    {passportFilesCount} ملف متاح
                  </span>
                </div>
              </div>

              <div className="h-px bg-gradient-to-l from-[#2E72A8]/30 via-slate-100 to-[#D17146]/30" />

              {/* =================================================
                  DOCUMENT TABLE
              ================================================= */}

              <div className="p-3 sm:p-5">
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
                  getPermissions={getPassportPermissions}
                />
              </div>
            </section>
          </>
        )}

        {/* =================================================
            ADD / EDIT MODAL
        ================================================= */}

        {showAddModal &&
          selectedTrip &&
          canOpenDocumentModal && (
            <AddDocumentModal
              type="passport"
              tripId={selectedTrip}
              selectedCustomerId={selectedCustomer?._id || ""}
              document={editingDocument}
              mode={documentMode}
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
          <DocumentPreview
            preview={preview}
            onClose={closePreview}
          />
        )}
      </div>
    </div>
  );
}
