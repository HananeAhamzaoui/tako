import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import {
  X,
  UserRound,
  BedDouble,
  CircleCheck,
  CircleX,
  UsersRound,
  UserPlus,
  UserCheck,
  WalletCards,
  FileText,
  Plane,
  Ticket,
  Phone,
  StickyNote,
  Upload,
  CalendarDays,
  ShieldCheck,
  Save,
  Loader2,
  AlertCircle,
  Building2,
  ChevronDown,
  Eye,
  Plus,
  User,
} from "lucide-react";

import Swal from "sweetalert2";

import api from "../../api";

export default function CustomerModal({ tripId, room, customer, close }) {
  const queryClient = useQueryClient();

  // =====================================================
  // MODE
  // =====================================================

  const isEdit = Boolean(customer?._id);
  const customerId = customer?._id;

  // =====================================================
  // STATES
  // =====================================================

  const [accountMode, setAccountMode] = useState("existing");
  const [saving, setSaving] = useState(false);

  // =====================================================
  // SOURCE STATES
  // =====================================================

  const [sourceMode, setSourceMode] = useState("existing");
  const [creatingSource, setCreatingSource] = useState(false);

  const [newSource, setNewSource] = useState({
    type: "person",
    name: "",
    agencyId: "",
    phone: "",
    note: "",
  });

  // =====================================================
  // EXISTING PASSPORT IMAGE
  // =====================================================

  const [existingPassportImage, setExistingPassportImage] = useState("");

  const [passportPreview, setPassportPreview] = useState(null);

  // =====================================================
  // FORM
  // =====================================================

  const [form, setForm] = useState({
    arFirstName: "",
    arLastName: "",

    frFirstName: "",
    frLastName: "",

    note: "",

    accountId: "",
    sourceId: "",

    programId: "",
    programPrice: "",
    agreedPrice: "",

    passportNumber: "",
    passportExpiryDate: "",

    passportFile: null,

    visaRequired: false,
    ticketRequired: false,

    confirmed: false,
  });

  // =====================================================
  // NEW ACCOUNT
  // =====================================================

  const [newAccount, setNewAccount] = useState({
    type: "family",
    phone: "",
    note: "",
    sourceId: "",
  });

  // =====================================================
  // ACCOUNTS
  // =====================================================

  const { data: accounts = [], isLoading: accountsLoading } = useQuery({
    queryKey: ["accounts", tripId],

    queryFn: async () => {
      const res = await api.get("/accounts");

      const allAccounts = Array.isArray(res.data) ? res.data : [];

      return allAccounts.filter((account) => {
        const sameTrip =
          !tripId ||
          !account.tripId ||
          String(account.tripId?._id || account.tripId) === String(tripId);

        return sameTrip;
      });
    },
  });

  // =====================================================
  // SOURCES
  // =====================================================

  const { data: sources = [], isLoading: sourcesLoading } = useQuery({
    queryKey: ["sources"],

    queryFn: async () => {
      const res = await api.get("/sources");

      if (Array.isArray(res.data)) {
        return res.data;
      }

      return res.data?.sources || res.data?.data || [];
    },
  });

  // =====================================================
  // PROGRAMS
  // =====================================================

  const { data: programs = [], isLoading: programsLoading } = useQuery({
    queryKey: ["programs", tripId],

    queryFn: async () => {
      const res = await api.get("/programs");

      const allPrograms = Array.isArray(res.data) ? res.data : [];

      if (!tripId) {
        return allPrograms;
      }

      return allPrograms.filter(
        (program) =>
          Array.isArray(program.tripIds) &&
          program.tripIds.some(
            (id) => String(id?._id || id) === String(tripId),
          ),
      );
    },

    enabled: !!tripId,
  });

  // =====================================================
  // EDIT INITIALIZATION
  // =====================================================

  useEffect(() => {
    if (!customer) {
      return;
    }

    const passport =
      customer.passportId && typeof customer.passportId === "object"
        ? customer.passportId
        : null;

    const account =
      customer.accountId && typeof customer.accountId === "object"
        ? customer.accountId
        : null;

    const passportImage =
      passport?.image || passport?.file || passport?.imageUrl || "";

    // ===================================================
    // SOURCE ID
    // ===================================================

    const accountSourceId = account?.sourceId?._id || account?.sourceId || "";

    setExistingPassportImage(passportImage || "");

    setPassportPreview(null);

    setForm({
      arFirstName: customer.arFirstName || "",

      arLastName: customer.arLastName || "",

      frFirstName: customer.frFirstName || "",

      frLastName: customer.frLastName || "",

      note: customer.note || "",

      accountId: customer.accountId?._id || customer.accountId || "",

      sourceId: accountSourceId,

      programId: customer.programId?._id || customer.programId || "",

      programPrice:
        customer.programPrice !== undefined && customer.programPrice !== null
          ? customer.programPrice
          : "",

      agreedPrice:
        customer.agreedPrice !== undefined && customer.agreedPrice !== null
          ? customer.agreedPrice
          : "",

      passportNumber: passport?.number || "",

      passportExpiryDate: passport?.expiryDate
        ? String(passport.expiryDate).slice(0, 10)
        : "",

      passportFile: null,

      visaRequired: Boolean(customer.visaRequired),

      ticketRequired: Boolean(customer.ticketRequired),

      confirmed: Boolean(customer.confirmed),
    });

    // ===================================================
    // EXISTING ACCOUNT
    // ===================================================

    if (account || customer.accountId) {
      setAccountMode("existing");
    } else {
      setAccountMode("new");
    }

    // ===================================================
    // ACCOUNT SOURCE MODE
    // ===================================================

    if (accountSourceId) {
      setSourceMode("existing");
    } else {
      setSourceMode("existing");
    }

    // ===================================================
    // PREPARE NEW ACCOUNT
    // ===================================================

    if (account) {
      setNewAccount({
        type: account.type === "solo" ? "solo" : "family",

        phone: account.phone || "",

        note: account.note || "",

        sourceId: accountSourceId,
      });
    }
  }, [customer]);

  // =====================================================
  // CLEAN PREVIEW URL
  // =====================================================

  useEffect(() => {
    return () => {
      if (passportPreview && passportPreview.startsWith("blob:")) {
        URL.revokeObjectURL(passportPreview);
      }
    };
  }, [passportPreview]);

  // =====================================================
  // FORM UPDATE
  // =====================================================

  const updateForm = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // =====================================================
  // NEW ACCOUNT UPDATE
  // =====================================================

  const updateNewAccount = (field, value) => {
    setNewAccount((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // =====================================================
  // NEW SOURCE UPDATE
  // =====================================================

  const updateNewSource = (field, value) => {
    setNewSource((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // =====================================================
  // PROGRAM CHANGE
  // =====================================================

  const handleProgramChange = (programId) => {
    const program = programs.find(
      (item) => String(item._id) === String(programId),
    );

    if (!program) {
      setForm((prev) => ({
        ...prev,

        programId: "",

        programPrice: "",

        agreedPrice: "",
      }));

      return;
    }

    const price =
      program.price === undefined ||
      program.price === null ||
      program.price === ""
        ? ""
        : Number(program.price);

    setForm((prev) => ({
      ...prev,

      programId: program._id,

      programPrice: price,

      agreedPrice: price,
    }));
  };

  // =====================================================
  // SELECTED ACCOUNT
  // =====================================================

  const selectedAccount = accounts.find(
    (account) => String(account._id) === String(form.accountId),
  );

  // =====================================================
  // SELECTED SOURCE
  // =====================================================

  const selectedSource = sources.find(
    (source) =>
      String(source._id) ===
      String(accountMode === "new" ? newAccount.sourceId : form.sourceId),
  );

  // =====================================================
  // ACCOUNT TYPE LABEL
  // =====================================================

  const getAccountTypeLabel = (account) => {
    if (account?.type === "solo") {
      return "فردي";
    }

    if (account?.type === "family") {
      return "عائلي";
    }

    return "-";
  };

  // =====================================================
  // SOURCE TYPE LABEL
  // =====================================================

  const getSourceTypeLabel = (source) => {
    if (source?.type === "agency") {
      return "وكالة";
    }

    if (source?.type === "person") {
      return "شخص";
    }

    return "-";
  };

  // =====================================================
  // RESPONSIBLE CUSTOMER NAME
  // =====================================================

  const getResponsibleName = (account) => {
    const responsible = account?.responsibleCustomerId;

    if (!responsible) {
      return account?.type === "solo" ? "المعتمر نفسه" : "لا يوجد مسؤول";
    }

    const firstName = responsible.arFirstName || responsible.frFirstName || "";

    const lastName = responsible.arLastName || responsible.frLastName || "";

    const name = `${firstName} ${lastName}`.trim();

    return name || "بدون اسم";
  };

  // =====================================================
  // SOURCE NAME
  // =====================================================

  const getSourceName = (source) => {
    if (!source) {
      return "بدون مصدر";
    }

    return source.name || "بدون اسم";
  };

  // =====================================================
  // CREATE SOURCE
  // =====================================================

  const createSource = async () => {
    if (creatingSource) {
      return null;
    }

    const name = newSource.name.trim();

    if (!name) {
      await Swal.fire({
        icon: "warning",

        title: "اسم المصدر مطلوب",

        text: "يرجى إدخال اسم المصدر قبل الحفظ",

        confirmButtonText: "حسناً",

        confirmButtonColor: "#2563eb",

        customClass: {
          popup: "rounded-3xl",

          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });

      return null;
    }

    try {
      setCreatingSource(true);

      const payload = {
        type: newSource.type,

        name,

        agencyId:
          newSource.type === "agency" && newSource.agencyId.trim()
            ? newSource.agencyId.trim()
            : null,

        phone: newSource.phone.trim(),

        note: newSource.note.trim(),
      };

      const response = await api.post("/sources", payload);

      const createdSource =
        response.data?.source || response.data?.data || response.data;

      const sourceId = createdSource?._id;

      if (!sourceId) {
        throw new Error("تم إنشاء المصدر ولكن لم يتم إرجاع معرف المصدر");
      }

      // =================================================
      // UPDATE SOURCE LIST
      // =================================================

      await queryClient.invalidateQueries({
        queryKey: ["sources"],
      });

      // =================================================
      // SELECT NEW SOURCE
      // =================================================

      if (accountMode === "new") {
        updateNewAccount("sourceId", sourceId);
      } else {
        updateForm("sourceId", sourceId);
      }

      // =================================================
      // RETURN TO EXISTING SOURCE MODE
      // =================================================

      setSourceMode("existing");

      // =================================================
      // RESET NEW SOURCE FORM
      // =================================================

      setNewSource({
        type: "person",

        name: "",

        agencyId: "",

        phone: "",

        note: "",
      });

      await Swal.fire({
        icon: "success",

        title: "تمت إضافة المصدر",

        text: "تم إنشاء المصدر واختياره للحساب",

        confirmButtonText: "حسناً",

        confirmButtonColor: "#2563eb",

        customClass: {
          popup: "rounded-3xl",

          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });

      return sourceId;
    } catch (error) {
      console.error("CREATE SOURCE ERROR:", error);

      const data = error.response?.data;

      await Swal.fire({
        icon: "error",

        title: "تعذر إضافة المصدر",

        text:
          data?.message ||
          data?.error ||
          error.message ||
          "حدث خطأ أثناء إنشاء المصدر",

        confirmButtonText: "حسناً",

        confirmButtonColor: "#ef4444",

        customClass: {
          popup: "rounded-3xl",

          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });

      return null;
    } finally {
      setCreatingSource(false);
    }
  };

  // =====================================================
  // PASSPORT FILE
  // =====================================================

  const handlePassportFile = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      updateForm("passportFile", null);

      setPassportPreview(null);

      return;
    }

    updateForm("passportFile", file);

    const previewUrl = URL.createObjectURL(file);

    setPassportPreview(previewUrl);
  };

  // =====================================================
  // PASSPORT IMAGE URL
  // =====================================================

  const getPassportImageUrl = () => {
    if (passportPreview) {
      return passportPreview;
    }

    if (!existingPassportImage) {
      return "";
    }

    if (
      existingPassportImage.startsWith("http://") ||
      existingPassportImage.startsWith("https://") ||
      existingPassportImage.startsWith("blob:") ||
      existingPassportImage.startsWith("data:")
    ) {
      return existingPassportImage;
    }

    return existingPassportImage;
  };

  // =====================================================
  // SAVE
  // =====================================================

  const save = async () => {
    if (saving) {
      return;
    }

    const payload = {};

    // =================================================
    // CUSTOMER INFORMATION
    // =================================================

    if (form.arFirstName.trim()) {
      payload.arFirstName = form.arFirstName.trim();
    }

    if (form.arLastName.trim()) {
      payload.arLastName = form.arLastName.trim();
    }

    if (form.frFirstName.trim()) {
      payload.frFirstName = form.frFirstName.trim();
    }

    if (form.frLastName.trim()) {
      payload.frLastName = form.frLastName.trim();
    }

    if (form.note.trim()) {
      payload.note = form.note.trim();
    }

    // =================================================
    // TRIP + ROOM
    // CREATE ONLY
    // =================================================

    if (!isEdit) {
      if (tripId) {
        payload.tripId = tripId;
      }

      if (room?._id) {
        payload.roomId = room._id;
      }
    }

    // =================================================
    // PROGRAM
    // =================================================

    if (form.programId) {
      payload.programId = form.programId;
    } else if (isEdit) {
      payload.programId = null;
    }

    // =================================================
    // PROGRAM PRICE
    // =================================================

    if (form.programPrice !== "" && form.programPrice !== null) {
      const price = Number(form.programPrice);

      if (Number.isFinite(price) && price >= 0) {
        payload.programPrice = price;
      }
    } else if (isEdit) {
      payload.programPrice = null;
    }

    // =================================================
    // AGREED PRICE
    // =================================================

    if (form.agreedPrice !== "" && form.agreedPrice !== null) {
      const price = Number(form.agreedPrice);

      if (Number.isFinite(price) && price >= 0) {
        payload.agreedPrice = price;
      }
    } else if (isEdit) {
      payload.agreedPrice = null;
    }

    // =================================================
    // CONFIRMED
    // =================================================

    payload.confirmed = Boolean(form.confirmed);

    // =================================================
    // DOCUMENT REQUIREMENTS
    // =================================================

    payload.visaRequired = Boolean(form.visaRequired);

    payload.ticketRequired = Boolean(form.ticketRequired);

    // =================================================
    // PASSPORT
    // =================================================

    const passportNumber = form.passportNumber.trim();

    const passportExpiryDate = form.passportExpiryDate || "";

    const hasPassportData = Boolean(passportNumber || passportExpiryDate);

    if (hasPassportData) {
      payload.passport = {
        number: passportNumber,

        expiryDate: passportExpiryDate,
      };
    } else if (isEdit) {
      payload.passport = null;
    }

    // =================================================
    // EXISTING ACCOUNT
    // =================================================

    if (accountMode === "existing") {
      if (form.accountId) {
        payload.accountId = form.accountId;
      } else if (isEdit) {
        payload.accountId = null;
      }
    }

    // =================================================
    // NEW ACCOUNT
    // =================================================

    if (accountMode === "new") {
      payload.createAccount = true;

      payload.account = {
        type: newAccount.type === "solo" ? "solo" : "family",

        phone: newAccount.phone.trim(),

        note: newAccount.note.trim(),

        sourceId: newAccount.sourceId || null,
      };
    }

    // =================================================
    // SAVE
    // =================================================

    try {
      setSaving(true);

      let response;

      // =================================================
      // CREATE CUSTOMER
      // =================================================

      if (!isEdit) {
        response = await api.post("/customers", payload);
      }

      // =================================================
      // EDIT CUSTOMER
      // =================================================
      else {
        response = await api.put(`/customers/${customerId}`, payload);
      }

      const savedCustomer =
        response.data?.customer || response.data?.data || response.data;

      const savedCustomerId = savedCustomer?._id || customerId;

      // =================================================
      // EXISTING ACCOUNT SOURCE
      // =================================================

      if (accountMode === "existing" && form.accountId && form.sourceId) {
        await api.put(`/accounts/${form.accountId}`, {
          sourceId: form.sourceId,
        });
      }

      // =================================================
      // CLEAR EXISTING ACCOUNT SOURCE
      // =================================================

      if (accountMode === "existing" && form.accountId && !form.sourceId) {
        await api.put(`/accounts/${form.accountId}`, {
          sourceId: null,
        });
      }

      // =================================================
      // PASSPORT
      // =================================================

      if (savedCustomerId && hasPassportData) {
        let passportId =
          savedCustomer?.passportId?._id ||
          savedCustomer?.passportId ||
          customer?.passportId?._id ||
          customer?.passportId;

        // =================================================
        // REFRESH CUSTOMER
        // =================================================

        if (!passportId) {
          const refreshedResponse = await api.get(
            `/customers/${savedCustomerId}`,
          );

          const refreshedCustomer =
            refreshedResponse.data?.customer ||
            refreshedResponse.data?.data ||
            refreshedResponse.data;

          passportId =
            refreshedCustomer?.passportId?._id || refreshedCustomer?.passportId;
        }

        // =================================================
        // CREATE PASSPORT
        // =================================================

        if (!passportId) {
          const passportResponse = await api.post("/passports", {
            customerId: savedCustomerId,

            number: passportNumber,

            expiryDate: passportExpiryDate,

            image: "",

            note: "",
          });

          passportId =
            passportResponse.data?.passport?._id ||
            passportResponse.data?.data?._id ||
            passportResponse.data?._id;

          if (!passportId) {
            throw new Error("تم حفظ المعتمر ولكن لم يتم إنشاء الجواز");
          }

          await api.put(`/customers/${savedCustomerId}`, {
            passportId,
          });
        }

        // =================================================
        // UPDATE EXISTING PASSPORT
        // =================================================
        else {
          await api.put(`/passports/${passportId}`, {
            customerId: savedCustomerId,

            number: passportNumber,

            expiryDate: passportExpiryDate,
          });
        }

        // =================================================
        // UPLOAD PASSPORT IMAGE
        // =================================================

        if (form.passportFile) {
          const formData = new FormData();

          formData.append("file", form.passportFile);

          await api.post(`/documents/passport/${passportId}/file`, formData);
        }
      }

      // =================================================
      // INVALIDATE CUSTOMERS
      // =================================================

      await queryClient.invalidateQueries({
        queryKey: ["customers", tripId],
      });

      // =================================================
      // INVALIDATE ACCOUNTS
      // =================================================

      await queryClient.invalidateQueries({
        queryKey: ["accounts"],
      });

      // =================================================
      // INVALIDATE SOURCES
      // =================================================

      await queryClient.invalidateQueries({
        queryKey: ["sources"],
      });

      // =================================================
      // SUCCESS
      // =================================================

      await Swal.fire({
        icon: "success",

        title: isEdit ? "تم تعديل المعتمر" : "تمت إضافة المعتمر",

        text: isEdit
          ? "تم حفظ تعديلات المعتمر بنجاح"
          : "تم حفظ بيانات المعتمر بنجاح",

        confirmButtonText: "حسناً",

        confirmButtonColor: "#2563eb",

        customClass: {
          popup: "rounded-3xl",

          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });

      close();
    } catch (error) {
      console.error(
        isEdit ? "UPDATE CUSTOMER ERROR:" : "CREATE CUSTOMER ERROR:",
        error,
      );

      const data = error.response?.data;

      // =================================================
      // VALIDATION ERRORS
      // =================================================

      if (data?.errors && typeof data.errors === "object") {
        const details = Object.entries(data.errors)
          .map(([field, message]) => `${field}: ${message}`)
          .join("\n");

        await Swal.fire({
          icon: "error",

          title: isEdit ? "تعذر تعديل المعتمر" : "تعذر إضافة المعتمر",

          text: `${
            data.message || "حدث خطأ أثناء حفظ بيانات المعتمر"
          }\n\n${details}`,

          confirmButtonText: "حسناً",

          confirmButtonColor: "#ef4444",

          customClass: {
            popup: "rounded-3xl",

            confirmButton: "rounded-xl px-6 py-2.5",
          },
        });
      } else {
        await Swal.fire({
          icon: "error",

          title: isEdit ? "تعذر تعديل المعتمر" : "تعذر إضافة المعتمر",

          text:
            data?.message ||
            data?.error ||
            error.message ||
            "حدث خطأ أثناء حفظ بيانات المعتمر",

          confirmButtonText: "حسناً",

          confirmButtonColor: "#ef4444",

          customClass: {
            popup: "rounded-3xl",

            confirmButton: "rounded-xl px-6 py-2.5",
          },
        });
      }
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // ROOM
  // =====================================================

  const capacity = Number(room?.capacity || 0);

  const occupied = room?.customers?.length || 0;

  const isFull = capacity > 0 && occupied >= capacity;

  // =====================================================
  // SHARED STYLES
  // =====================================================

  const inputClass =
    "h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50 disabled:cursor-not-allowed disabled:bg-slate-50";

  const labelClass = "mb-2 block text-xs font-bold text-slate-600";

  // =====================================================
  // SECTION HEADER
  // =====================================================

  const SectionHeader = ({ icon: Icon, title, description }) => (
    <div className="mb-5 flex items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
        <Icon size={19} strokeWidth={2.2} />
      </div>

      <div>
        <h3 className="text-sm font-bold text-slate-800">{title}</h3>

        {description && (
          <p className="mt-0.5 text-[11px] text-slate-400">{description}</p>
        )}
      </div>
    </div>
  );

  // =====================================================
  // SOURCE SELECT
  // =====================================================

  const SourceSelector = () => {
    const currentSourceId =
      accountMode === "new" ? newAccount.sourceId : form.sourceId;

    const updateSource = (value) => {
      if (accountMode === "new") {
        updateNewAccount("sourceId", value);
      } else {
        updateForm("sourceId", value);
      }
    };

    return (
      <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50 p-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-purple-600">
              <User size={15} />
            </div>

            <div>
              <p className="text-xs font-bold text-slate-700">مصدر الحساب</p>

              <p className="text-[10px] text-slate-400">
                اختر المصدر أو أضف مصدراً جديداً
              </p>
            </div>
          </div>

          {selectedSource && (
            <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[10px] font-bold text-purple-600">
              {getSourceTypeLabel(selectedSource)}
            </span>
          )}
        </div>

        {/* SOURCE MODE */}

        <div className="mb-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={saving || creatingSource}
            onClick={() => setSourceMode("existing")}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-bold transition ${
              sourceMode === "existing"
                ? "border-purple-200 bg-purple-50 text-purple-700"
                : "border-slate-100 bg-white text-slate-500 hover:bg-slate-50"
            }`}
          >
            <FileText size={16} />

            <span>مصدر موجود</span>
          </button>

          <button
            type="button"
            disabled={saving || creatingSource}
            onClick={() => setSourceMode("new")}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-bold transition ${
              sourceMode === "new"
                ? "border-orange-200 bg-orange-50 text-orange-700"
                : "border-slate-100 bg-white text-slate-500 hover:bg-slate-50"
            }`}
          >
            <Plus size={16} />

            <span>مصدر جديد</span>
          </button>
        </div>

        {/* EXISTING SOURCE */}

        {sourceMode === "existing" && (
          <div>
            <label className={labelClass}>اختر المصدر</label>

            <div className="relative">
              <select
                value={currentSourceId}
                onChange={(e) => updateSource(e.target.value)}
                disabled={sourcesLoading || saving}
                className={`${inputClass} appearance-none pl-10`}
              >
                <option value="">
                  {sourcesLoading ? "جاري تحميل المصادر..." : "بدون مصدر"}
                </option>

                {sources.map((source) => (
                  <option key={source._id} value={source._id}>
                    {getSourceTypeLabel(source)} - {source.name || "بدون اسم"}
                    {source.phone ? ` - ${source.phone}` : ""}
                  </option>
                ))}
              </select>

              <ChevronDown
                size={17}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>

            {/* SELECTED SOURCE INFO */}

            {selectedSource && (
              <div className="mt-3 rounded-xl border border-purple-100 bg-white p-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[9px] text-slate-400">الاسم</p>

                    <p className="mt-1 text-xs font-bold text-slate-700">
                      {selectedSource.name || "-"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] text-slate-400">النوع</p>

                    <p className="mt-1 text-xs font-bold text-purple-600">
                      {getSourceTypeLabel(selectedSource)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] text-slate-400">الهاتف</p>

                    <p
                      className="mt-1 text-xs font-bold text-slate-700"
                      dir="ltr"
                    >
                      {selectedSource.phone || "-"}
                    </p>
                  </div>

                  {selectedSource.type === "agency" && (
                    <div>
                      <p className="text-[9px] text-slate-400">الوكالة</p>

                      <p className="mt-1 text-xs font-bold text-slate-700">
                        {selectedSource.agencyId?.name ||
                          selectedSource.agencyId ||
                          "-"}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* NEW SOURCE */}

        {sourceMode === "new" && (
          <div className="rounded-2xl border border-orange-100 bg-orange-50/50 p-4">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500 text-white">
                <Plus size={15} />
              </div>

              <div>
                <p className="text-xs font-bold text-orange-800">
                  إضافة مصدر جديد
                </p>

                <p className="text-[10px] text-orange-600/70">
                  سيتم حفظ المصدر في قاعدة البيانات
                </p>
              </div>
            </div>

            {/* SOURCE TYPE */}

            <div className="mb-4">
              <label className={labelClass}>نوع المصدر</label>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={saving || creatingSource}
                  onClick={() => updateNewSource("type", "person")}
                  className={`flex items-center gap-3 rounded-2xl border p-3 text-right transition ${
                    newSource.type === "person"
                      ? "border-blue-200 bg-blue-50 shadow-sm"
                      : "border-slate-100 bg-white hover:border-blue-100"
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      newSource.type === "person"
                        ? "bg-blue-500 text-white"
                        : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    <UserRound size={17} />
                  </div>

                  <div>
                    <p
                      className={`text-xs font-bold ${
                        newSource.type === "person"
                          ? "text-blue-700"
                          : "text-slate-600"
                      }`}
                    >
                      شخص
                    </p>

                    <p className="mt-0.5 text-[9px] text-slate-400">
                      مصدر فردي
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={saving || creatingSource}
                  onClick={() => updateNewSource("type", "agency")}
                  className={`flex items-center gap-3 rounded-2xl border p-3 text-right transition ${
                    newSource.type === "agency"
                      ? "border-purple-200 bg-purple-50 shadow-sm"
                      : "border-slate-100 bg-white hover:border-purple-100"
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      newSource.type === "agency"
                        ? "bg-purple-500 text-white"
                        : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    <Building2 size={17} />
                  </div>

                  <div>
                    <p
                      className={`text-xs font-bold ${
                        newSource.type === "agency"
                          ? "text-purple-700"
                          : "text-slate-600"
                      }`}
                    >
                      وكالة
                    </p>

                    <p className="mt-0.5 text-[9px] text-slate-400">
                      مصدر وكالة
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* NAME */}

            <div className="mb-3">
              <label className={labelClass}>اسم المصدر</label>

              <input
                type="text"
                placeholder={
                  newSource.type === "agency" ? "اسم الوكالة" : "اسم الشخص"
                }
                value={newSource.name}
                onChange={(e) => updateNewSource("name", e.target.value)}
                disabled={saving || creatingSource}
                className={inputClass}
              />
            </div>

            {/* AGENCY ID */}

            {newSource.type === "agency" && (
              <div className="mb-3">
                <label className={labelClass}>معرف الوكالة</label>

                <input
                  type="text"
                  placeholder="Agency ID - اختياري"
                  value={newSource.agencyId}
                  onChange={(e) => updateNewSource("agencyId", e.target.value)}
                  disabled={saving || creatingSource}
                  className={`${inputClass} text-left`}
                  dir="ltr"
                />
              </div>
            )}

            {/* PHONE */}

            <div className="mb-3">
              <label className={labelClass}>الهاتف</label>

              <div className="relative">
                <Phone
                  size={16}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="tel"
                  placeholder="الهاتف - اختياري"
                  value={newSource.phone}
                  onChange={(e) => updateNewSource("phone", e.target.value)}
                  disabled={saving || creatingSource}
                  className={`${inputClass} pr-10`}
                  dir="ltr"
                />
              </div>
            </div>

            {/* NOTE */}

            <div className="mb-4">
              <label className={labelClass}>ملاحظة</label>

              <textarea
                placeholder="ملاحظة المصدر - اختياري"
                value={newSource.note}
                onChange={(e) => updateNewSource("note", e.target.value)}
                disabled={saving || creatingSource}
                className={`${inputClass} h-auto min-h-[80px] resize-none pt-3`}
                rows={3}
              />
            </div>

            {/* CREATE SOURCE BUTTON */}

            <button
              type="button"
              onClick={createSource}
              disabled={saving || creatingSource}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-orange-500 to-orange-400 text-xs font-bold text-white shadow-lg shadow-orange-100 transition hover:from-orange-600 hover:to-orange-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {creatingSource ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  جاري إنشاء المصدر...
                </>
              ) : (
                <>
                  <Plus size={17} />
                  إضافة المصدر
                </>
              )}
            </button>
          </div>
        )}
      </div>
    );
  };

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
    >
      {/* =================================================
          MODAL
      ================================================= */}

      <div className="relative flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] border border-white/70 bg-white shadow-[0_25px_80px_rgba(15,23,42,0.25)]">
        {/* TOP ACCENT */}

        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-l from-blue-600 via-blue-500 to-orange-400" />

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="shrink-0 border-b border-slate-100 bg-white px-5 py-5 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-100">
                {isEdit ? (
                  <UserCheck size={23} strokeWidth={2} />
                ) : (
                  <UserPlus size={23} strokeWidth={2} />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                    {isEdit ? "تعديل معتمر" : "إضافة معتمر"}
                  </h2>

                  <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-600">
                    {isEdit ? "تعديل البيانات" : "بيانات جديدة"}
                  </span>
                </div>

                <p className="mt-1 text-xs text-slate-400">
                  {isEdit
                    ? "عدّل بيانات المعتمر والحساب والمصدر والبرنامج والوثائق"
                    : "أضف بيانات المعتمر واربطه بالغرفة والحساب والمصدر والبرنامج"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={close}
              disabled={saving || creatingSource}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition hover:border-red-100 hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-50"
              title="إغلاق"
            >
              <X size={19} />
            </button>
          </div>

          {/* ROOM SUMMARY */}

          <div className="mt-5 grid grid-cols-3 gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
              <BedDouble size={16} className="text-blue-500" />

              <div className="min-w-0">
                <p className="text-[9px] font-medium text-slate-400">الغرفة</p>

                <p className="truncate text-xs font-bold text-slate-700">
                  {room?.number || "-"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
              <Building2 size={16} className="text-orange-500" />

              <div className="min-w-0">
                <p className="text-[9px] font-medium text-slate-400">النوع</p>

                <p className="truncate text-xs font-bold text-slate-700">
                  {room?.type || "-"}
                </p>
              </div>
            </div>

            <div
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 ${
                isFull
                  ? "border-orange-100 bg-orange-50"
                  : "border-emerald-100 bg-emerald-50"
              }`}
            >
              <UsersRound
                size={16}
                className={isFull ? "text-orange-500" : "text-emerald-500"}
              />

              <div className="min-w-0">
                <p
                  className={`text-[9px] font-medium ${
                    isFull ? "text-orange-500" : "text-emerald-500"
                  }`}
                >
                  الإشغال
                </p>

                <p
                  className={`text-xs font-extrabold ${
                    isFull ? "text-orange-700" : "text-emerald-700"
                  }`}
                >
                  {occupied} / {capacity}
                </p>
              </div>
            </div>
          </div>

          {isFull && !isEdit && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-orange-100 bg-orange-50 px-3 py-2 text-[11px] font-medium text-orange-700">
              <AlertCircle size={15} />

              <span>الغرفة ممتلئة، ولكن يمكنك إضافة معتمر إضافي.</span>
            </div>
          )}
        </div>

        {/* =================================================
            BODY
        ================================================= */}

        <div className="min-h-0 flex-1 overflow-y-auto bg-[#f8fafc] px-5 py-6 sm:px-7">
          <div className="space-y-5">
            {/* =================================================
                CUSTOMER INFORMATION
            ================================================= */}

            <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <SectionHeader
                icon={UserRound}
                title="معلومات المعتمر"
                description="أدخل الاسم بالعربية والفرنسية"
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>الاسم بالعربية</label>

                  <input
                    type="text"
                    placeholder="الاسم"
                    value={form.arFirstName}
                    onChange={(e) => updateForm("arFirstName", e.target.value)}
                    disabled={saving}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>النسب بالعربية</label>

                  <input
                    type="text"
                    placeholder="النسب"
                    value={form.arLastName}
                    onChange={(e) => updateForm("arLastName", e.target.value)}
                    disabled={saving}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Prénom</label>

                  <input
                    type="text"
                    placeholder="Prénom"
                    value={form.frFirstName}
                    onChange={(e) => updateForm("frFirstName", e.target.value)}
                    disabled={saving}
                    className={`${inputClass} text-left`}
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className={labelClass}>Nom</label>

                  <input
                    type="text"
                    placeholder="Nom"
                    value={form.frLastName}
                    onChange={(e) => updateForm("frLastName", e.target.value)}
                    disabled={saving}
                    className={`${inputClass} text-left`}
                    dir="ltr"
                  />
                </div>
              </div>
            </section>

            {/* =================================================
                PROGRAM + PRICE
            ================================================= */}

            <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <SectionHeader
                icon={WalletCards}
                title="البرنامج والأسعار"
                description="اختر البرنامج وحدد الأسعار المالية"
              />

              <div>
                <label className={labelClass}>البرنامج</label>

                <div className="relative">
                  <select
                    value={form.programId}
                    onChange={(e) => handleProgramChange(e.target.value)}
                    disabled={programsLoading || saving}
                    className={`${inputClass} appearance-none pl-10`}
                  >
                    <option value="">
                      {programsLoading
                        ? "جاري تحميل البرامج..."
                        : "بدون برنامج"}
                    </option>

                    {programs.map((program) => (
                      <option key={program._id} value={program._id}>
                        برنامج {program.number} - {program.name} -{" "}
                        {Number(program.price || 0).toLocaleString("fr-MA")} DH
                      </option>
                    ))}
                  </select>

                  <ChevronDown
                    size={17}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>سعر البرنامج</label>

                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="اختياري"
                      value={form.programPrice}
                      onChange={(e) =>
                        updateForm("programPrice", e.target.value)
                      }
                      disabled={saving}
                      className={`${inputClass} pl-14`}
                    />

                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                      DH
                    </span>
                  </div>
                </div>

                <div>
                  <label className={labelClass}>السعر المتفق عليه</label>

                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="اختياري"
                      value={form.agreedPrice}
                      onChange={(e) =>
                        updateForm("agreedPrice", e.target.value)
                      }
                      disabled={saving}
                      className={`${inputClass} pl-14`}
                    />

                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                      DH
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* =================================================
                CONFIRMED
            ================================================= */}

            <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <SectionHeader
                icon={ShieldCheck}
                title="حالة الحجز"
                description="حدد ما إذا كان الحجز مؤكداً"
              />

              <div className="grid grid-cols-2 gap-3">
                <label
                  className={`group flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition ${
                    form.confirmed
                      ? "border-emerald-200 bg-emerald-50 shadow-sm"
                      : "border-slate-100 bg-slate-50 hover:border-emerald-100 hover:bg-emerald-50/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="confirmed"
                    checked={form.confirmed === true}
                    onChange={() => updateForm("confirmed", true)}
                    className="sr-only"
                  />

                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      form.confirmed
                        ? "bg-emerald-500 text-white"
                        : "bg-white text-slate-400"
                    }`}
                  >
                    <CircleCheck size={21} />
                  </div>

                  <div>
                    <p
                      className={`text-xs font-bold ${
                        form.confirmed ? "text-emerald-700" : "text-slate-600"
                      }`}
                    >
                      مؤكد
                    </p>

                    <p className="mt-0.5 text-[10px] text-slate-400">
                      الحجز مؤكد
                    </p>
                  </div>
                </label>

                <label
                  className={`group flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition ${
                    !form.confirmed
                      ? "border-orange-200 bg-orange-50 shadow-sm"
                      : "border-slate-100 bg-slate-50 hover:border-orange-100 hover:bg-orange-50/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="confirmed"
                    checked={form.confirmed === false}
                    onChange={() => updateForm("confirmed", false)}
                    className="sr-only"
                  />

                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      !form.confirmed
                        ? "bg-orange-500 text-white"
                        : "bg-white text-slate-400"
                    }`}
                  >
                    <CircleX size={21} />
                  </div>

                  <div>
                    <p
                      className={`text-xs font-bold ${
                        !form.confirmed ? "text-orange-700" : "text-slate-600"
                      }`}
                    >
                      غير مؤكد
                    </p>

                    <p className="mt-0.5 text-[10px] text-slate-400">
                      الحجز في الانتظار
                    </p>
                  </div>
                </label>
              </div>
            </section>

            {/* =================================================
                ACCOUNT
            ================================================= */}

            <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <SectionHeader
                icon={UsersRound}
                title="الحساب"
                description="اربط المعتمر بحساب ومصدر موجود أو أنشئ حساباً جديداً"
              />

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setAccountMode("existing")}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-bold transition ${
                    accountMode === "existing"
                      ? "border-blue-200 bg-blue-50 text-blue-700"
                      : "border-slate-100 bg-slate-50 text-slate-500 hover:bg-white"
                  }`}
                >
                  <UserCheck size={16} />

                  <span>حساب موجود</span>
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setAccountMode("new")}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-bold transition ${
                    accountMode === "new"
                      ? "border-orange-200 bg-orange-50 text-orange-700"
                      : "border-slate-100 bg-slate-50 text-slate-500 hover:bg-white"
                  }`}
                >
                  <UserPlus size={16} />

                  <span>حساب جديد</span>
                </button>
              </div>

              {/* =================================================
                  EXISTING ACCOUNT
              ================================================= */}

              {accountMode === "existing" && (
                <div className="mt-4">
                  <label className={labelClass}>اختر الحساب</label>

                  <div className="relative">
                    <select
                      value={form.accountId}
                      onChange={(e) => {
                        const accountId = e.target.value;

                        updateForm("accountId", accountId);

                        const account = accounts.find(
                          (item) => String(item._id) === String(accountId),
                        );

                        const sourceId =
                          account?.sourceId?._id || account?.sourceId || "";

                        updateForm("sourceId", sourceId);
                      }}
                      disabled={accountsLoading || saving}
                      className={`${inputClass} appearance-none pl-10`}
                    >
                      <option value="">
                        {accountsLoading
                          ? "جاري تحميل الحسابات..."
                          : "اختر حساباً"}
                      </option>

                      {accounts.map((account) => (
                        <option key={account._id} value={account._id}>
                          {account.type === "family" ? "عائلة" : "فرد"} -{" "}
                          {account.phone || "بدون هاتف"} -{" "}
                          {getResponsibleName(account)}
                        </option>
                      ))}
                    </select>

                    <ChevronDown
                      size={17}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>

                  {selectedAccount && (
                    <div className="mt-4 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-slate-50 p-4">
                      <div className="mb-3 flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500 text-white">
                          {selectedAccount.type === "solo" ? (
                            <UserRound size={15} />
                          ) : (
                            <UsersRound size={15} />
                          )}
                        </div>

                        <div>
                          <p className="text-xs font-bold text-slate-700">
                            معلومات الحساب
                          </p>

                          <p className="text-[10px] text-slate-400">
                            الحساب المحدد
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl bg-white/80 p-3">
                          <p className="text-[9px] text-slate-400">
                            نوع الحساب
                          </p>

                          <p className="mt-1 text-xs font-bold text-slate-700">
                            {getAccountTypeLabel(selectedAccount)}
                          </p>
                        </div>

                        <div className="rounded-xl bg-white/80 p-3">
                          <p className="text-[9px] text-slate-400">المسؤول</p>

                          <p className="mt-1 text-xs font-bold text-slate-700">
                            {getResponsibleName(selectedAccount)}
                          </p>
                        </div>

                        <div className="rounded-xl bg-white/80 p-3">
                          <p className="text-[9px] text-slate-400">الهاتف</p>

                          <p
                            className="mt-1 text-xs font-bold text-slate-700"
                            dir="ltr"
                          >
                            {selectedAccount.phone || "-"}
                          </p>
                        </div>

                        <div className="rounded-xl bg-white/80 p-3">
                          <p className="text-[9px] text-slate-400">
                            السعر الحالي
                          </p>

                          <p className="mt-1 text-sm font-extrabold text-blue-600">
                            {Number(
                              selectedAccount.agreedPrice || 0,
                            ).toLocaleString("fr-MA")}{" "}
                            DH
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SOURCE */}

                  <SourceSelector />
                </div>
              )}

              {/* =================================================
                  NEW ACCOUNT
              ================================================= */}

              {accountMode === "new" && (
                <div className="mt-4 rounded-2xl border border-orange-100 bg-orange-50/50 p-4">
                  <div className="mb-4 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500 text-white">
                      <UserPlus size={15} />
                    </div>

                    <div>
                      <p className="text-xs font-bold text-orange-800">
                        حساب جديد
                      </p>

                      <p className="text-[10px] text-orange-600/70">
                        اختر نوع الحساب ثم أضف بياناته
                      </p>
                    </div>
                  </div>

                  {/* ACCOUNT TYPE */}

                  <div className="mb-4">
                    <label className={labelClass}>نوع الحساب</label>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => updateNewAccount("type", "family")}
                        className={`flex items-center gap-3 rounded-2xl border p-4 text-right transition ${
                          newAccount.type === "family"
                            ? "border-blue-200 bg-blue-50 shadow-sm"
                            : "border-slate-100 bg-white hover:border-blue-100"
                        }`}
                      >
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            newAccount.type === "family"
                              ? "bg-blue-500 text-white"
                              : "bg-slate-100 text-slate-400"
                          }`}
                        >
                          <UsersRound size={19} />
                        </div>

                        <div>
                          <p
                            className={`text-xs font-bold ${
                              newAccount.type === "family"
                                ? "text-blue-700"
                                : "text-slate-600"
                            }`}
                          >
                            عائلي
                          </p>

                          <p className="mt-0.5 text-[10px] text-slate-400">
                            حساب لعائلة أو مجموعة
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => updateNewAccount("type", "solo")}
                        className={`flex items-center gap-3 rounded-2xl border p-4 text-right transition ${
                          newAccount.type === "solo"
                            ? "border-orange-200 bg-orange-50 shadow-sm"
                            : "border-slate-100 bg-white hover:border-orange-100"
                        }`}
                      >
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            newAccount.type === "solo"
                              ? "bg-orange-500 text-white"
                              : "bg-slate-100 text-slate-400"
                          }`}
                        >
                          <UserRound size={19} />
                        </div>

                        <div>
                          <p
                            className={`text-xs font-bold ${
                              newAccount.type === "solo"
                                ? "text-orange-700"
                                : "text-slate-600"
                            }`}
                          >
                            فردي
                          </p>

                          <p className="mt-0.5 text-[10px] text-slate-400">
                            حساب لمعتمر واحد
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* PHONE */}

                  <div className="mb-3 relative">
                    <Phone
                      size={16}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="tel"
                      placeholder="الهاتف - اختياري"
                      value={newAccount.phone}
                      onChange={(e) =>
                        updateNewAccount("phone", e.target.value)
                      }
                      disabled={saving}
                      className={`${inputClass} pr-10`}
                      dir="ltr"
                    />
                  </div>

                  {/* NOTE */}

                  <div>
                    <textarea
                      placeholder="ملاحظة الحساب - اختياري"
                      value={newAccount.note}
                      onChange={(e) => updateNewAccount("note", e.target.value)}
                      disabled={saving}
                      className={`${inputClass} h-auto min-h-[90px] resize-none pt-3`}
                      rows={3}
                    />
                  </div>

                  {/* SOURCE */}

                  <SourceSelector />
                </div>
              )}
            </section>

            {/* =================================================
                PASSPORT
            ================================================= */}

            <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <SectionHeader
                icon={FileText}
                title="الجواز"
                description="بيانات الجواز وصورته"
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>رقم الجواز</label>

                  <input
                    type="text"
                    placeholder="اختياري"
                    value={form.passportNumber}
                    onChange={(e) =>
                      updateForm("passportNumber", e.target.value)
                    }
                    disabled={saving}
                    className={`${inputClass} text-left`}
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className={labelClass}>تاريخ انتهاء الجواز</label>

                  <div className="relative">
                    <CalendarDays
                      size={16}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="date"
                      value={form.passportExpiryDate}
                      onChange={(e) =>
                        updateForm("passportExpiryDate", e.target.value)
                      }
                      disabled={saving}
                      className={`${inputClass} pr-10`}
                    />
                  </div>
                </div>
              </div>

              {/* EXISTING PASSPORT IMAGE */}

              {isEdit && existingPassportImage && !passportPreview && (
                <div className="mt-4">
                  <label className={labelClass}>صورة الجواز الحالية</label>

                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                    <div className="flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                          <FileText size={15} />
                        </div>

                        <div>
                          <p className="text-xs font-bold text-slate-700">
                            الجواز الحالي
                          </p>

                          <p className="text-[10px] text-slate-400">
                            يمكنك اختيار صورة جديدة لاستبدالها
                          </p>
                        </div>
                      </div>

                      <a
                        href={getPassportImageUrl()}
                        target="_blank"
                        rel="noreferrer"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                        title="عرض الصورة"
                      >
                        <Eye size={16} />
                      </a>
                    </div>

                    <div className="flex justify-center p-4">
                      <img
                        src={getPassportImageUrl()}
                        alt="Passport"
                        className="max-h-56 max-w-full rounded-xl object-contain shadow-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* NEW FILE */}

              <div className="mt-4">
                <label className={labelClass}>
                  {isEdit ? "استبدال صورة الجواز" : "صورة الجواز"}
                </label>

                <label
                  className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                    form.passportFile
                      ? "border-emerald-200 bg-emerald-50"
                      : "border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-blue-50/40"
                  }`}
                >
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePassportFile}
                    disabled={saving}
                    className="hidden"
                  />

                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl transition ${
                      form.passportFile
                        ? "bg-emerald-500 text-white"
                        : "bg-white text-blue-500 shadow-sm"
                    }`}
                  >
                    {form.passportFile ? (
                      <CircleCheck size={23} />
                    ) : (
                      <Upload size={23} />
                    )}
                  </div>

                  {form.passportFile ? (
                    <>
                      <p className="mt-3 max-w-full truncate px-4 text-xs font-bold text-emerald-700">
                        {form.passportFile.name}
                      </p>

                      <p className="mt-1 text-[10px] text-emerald-600">
                        سيتم استخدام الصورة الجديدة
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="mt-3 text-xs font-bold text-slate-600">
                        اضغط لاختيار صورة الجواز
                      </p>

                      <p className="mt-1 text-[10px] text-slate-400">
                        JPG / PNG / WEBP
                      </p>
                    </>
                  )}
                </label>
              </div>

              {/* NEW IMAGE PREVIEW */}

              {passportPreview && (
                <div className="mt-4 overflow-hidden rounded-2xl border border-emerald-200 bg-emerald-50">
                  <div className="flex items-center justify-between border-b border-emerald-100 px-4 py-3">
                    <div>
                      <p className="text-xs font-bold text-emerald-700">
                        الصورة الجديدة
                      </p>

                      <p className="text-[10px] text-emerald-600">
                        سيتم رفعها عند الحفظ
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        updateForm("passportFile", null);

                        setPassportPreview(null);
                      }}
                      disabled={saving}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-red-500 transition hover:bg-red-50"
                    >
                      <X size={15} />
                    </button>
                  </div>

                  <div className="flex justify-center p-4">
                    <img
                      src={passportPreview}
                      alt="New passport"
                      className="max-h-56 max-w-full rounded-xl object-contain shadow-sm"
                    />
                  </div>
                </div>
              )}
            </section>

            {/* =================================================
                DOCUMENT REQUIREMENTS
            ================================================= */}

            <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <SectionHeader
                icon={Plane}
                title="متطلبات الرحلة"
                description="حدد الوثائق المطلوبة لهذا المعتمر"
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* VISA */}

                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                      <FileText size={17} />
                    </div>

                    <div>
                      <p className="text-xs font-bold text-slate-700">
                        التأشيرة
                      </p>

                      <p className="text-[10px] text-slate-400">
                        هل التأشيرة مطلوبة؟
                      </p>
                    </div>
                  </div>

                  <div className="relative">
                    <select
                      value={form.visaRequired ? "required" : "not_required"}
                      onChange={(e) =>
                        updateForm(
                          "visaRequired",
                          e.target.value === "required",
                        )
                      }
                      disabled={saving}
                      className={`${inputClass} appearance-none pl-10`}
                    >
                      <option value="not_required">غير مطلوبة</option>

                      <option value="required">مطلوبة</option>
                    </select>

                    <ChevronDown
                      size={17}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </div>

                {/* TICKET */}

                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                      <Ticket size={17} />
                    </div>

                    <div>
                      <p className="text-xs font-bold text-slate-700">
                        التذكرة
                      </p>

                      <p className="text-[10px] text-slate-400">
                        هل التذكرة مطلوبة؟
                      </p>
                    </div>
                  </div>

                  <div className="relative">
                    <select
                      value={form.ticketRequired ? "required" : "not_required"}
                      onChange={(e) =>
                        updateForm(
                          "ticketRequired",
                          e.target.value === "required",
                        )
                      }
                      disabled={saving}
                      className={`${inputClass} appearance-none pl-10`}
                    >
                      <option value="not_required">غير مطلوبة</option>

                      <option value="required">مطلوبة</option>
                    </select>

                    <ChevronDown
                      size={17}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* =================================================
                NOTE
            ================================================= */}

            <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <SectionHeader
                icon={StickyNote}
                title="ملاحظة"
                description="أضف أي معلومات إضافية عن المعتمر"
              />

              <textarea
                placeholder="ملاحظة المعتمر - اختياري"
                value={form.note}
                onChange={(e) => updateForm("note", e.target.value)}
                disabled={saving}
                className={`${inputClass} h-auto min-h-[110px] resize-none pt-3`}
                rows={4}
              />
            </section>
          </div>
        </div>

        {/* =================================================
            FOOTER
        ================================================= */}

        <div className="shrink-0 border-t border-slate-100 bg-white px-5 py-4 sm:px-7">
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-start">
            <button
              type="button"
              onClick={close}
              disabled={saving || creatingSource}
              className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-xs font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X size={16} />
              إلغاء
            </button>

            <button
              type="button"
              onClick={save}
              disabled={
                saving ||
                creatingSource ||
                programsLoading ||
                accountsLoading ||
                sourcesLoading
              }
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-blue-500 px-7 text-xs font-bold text-white shadow-lg shadow-blue-100 transition hover:from-blue-700 hover:to-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  جاري الحفظ...
                </>
              ) : (
                <>
                  <Save size={17} />

                  {isEdit ? "حفظ التعديلات" : "حفظ المعتمر"}
                </>
              )}
            </button>
          </div>

          <div className="mt-3 flex items-center justify-center gap-1.5 text-[9px] text-slate-400">
            <ShieldCheck size={12} />

            <span>تأكد من صحة البيانات قبل الحفظ</span>
          </div>
        </div>
      </div>
    </div>
  );
}
