
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  swalWarning,
  swalConfirm,
  swalSuccess,
  swalError,
} from "../../../utils/swal";
import api from "../../../api";

export default function useCustomerModal({
  tripId,
  room,
  customer,
  close,
}) {
  const queryClient = useQueryClient();

  const isEdit = Boolean(customer?._id);
  const customerId = customer?._id;

  // =========================================================
  // PAGINATION
  // =========================================================

  const totalPages = 3;

  const [currentPage, setCurrentPage] = useState(1);

  const previousPage = () => {
    setCurrentPage((page) => Math.max(1, page - 1));
  };

  const nextPage = () => {
    setCurrentPage((page) => Math.min(totalPages, page + 1));
  };

  // =========================================================
  // STATES
  // =========================================================

  const [accountMode, setAccountMode] = useState("new");
  const [saving, setSaving] = useState(false);

  // =========================================================
  // SOURCE
  // =========================================================

  const [sourceMode, setSourceMode] = useState("existing");

  const [newSource, setNewSource] = useState({
    type: "person",
    name: "",
    phone: "",
  });

  // =========================================================
  // PASSPORT
  // CREATE ONLY
  // =========================================================

  const [passportPreview, setPassportPreview] = useState(null);

  // =========================================================
  // FORM
  // =========================================================

  const [form, setForm] = useState({
    arFirstName: "",
    arLastName: "",
    frFirstName: "",
    frLastName: "",
    note: [],
    accountId: "",
    sourceId: "",
    programId: "",
    programPrice: "",
    agreedPrice: "",

    passportNumber: "",
    passportExpiryDate: "",
    passportFile: null,

    visaRequired: true,
    ticketRequired: true,
    confirmed: true,
    needsHousing: true,
  });

  const [newAccount, setNewAccount] = useState({
    type: "family",
    phone: "",
    note: [],
  });

  // =========================================================
  // QUERIES
  // =========================================================

  const {
    data: accounts = [],
    isLoading: accountsLoading,
  } = useQuery({
    queryKey: ["accounts", tripId],

    queryFn: async () => {
      const res = await api.get(`/accounts/trip/${tripId}`);

      return Array.isArray(res.data) ? res.data : [];
    },

    enabled: !!tripId,
  });

  const {
    data: sources = [],
    isLoading: sourcesLoading,
  } = useQuery({
    queryKey: ["sources"],

    queryFn: async () => {
      const res = await api.get("/sources");

      if (Array.isArray(res.data)) {
        return res.data;
      }

      return res.data?.sources || res.data?.data || [];
    },
  });

  const {
    data: programs = [],
    isLoading: programsLoading,
  } = useQuery({
    queryKey: ["programs", tripId],

    queryFn: async () => {
      const res = await api.get(`/programs/trip/${tripId}`);

      return Array.isArray(res.data) ? res.data : [];
    },

    enabled: !!tripId,
  });

  // =========================================================
  // INITIALIZE
  // =========================================================

  useEffect(() => {
    setCurrentPage(1);

    // -------------------------------------------------------
    // CREATE
    // -------------------------------------------------------

    if (!customer) {
      setForm({
        arFirstName: "",
        arLastName: "",
        frFirstName: "",
        frLastName: "",
        note: [],
        accountId: "",
        sourceId: "",
        programId: "",
        programPrice: "",
        agreedPrice: "",

        passportNumber: "",
        passportExpiryDate: "",
        passportFile: null,

        visaRequired: true,
        ticketRequired: true,
        confirmed: true,
        needsHousing: true,
      });

      setNewAccount({
        type: "family",
        phone: "",
        note: [],
      });

      setSourceMode("existing");

      setNewSource({
        type: "person",
        name: "",
        phone: "",
      });

      setAccountMode("new");
      setPassportPreview(null);

      return;
    }

    // -------------------------------------------------------
    // EDIT
    // Passport is intentionally NOT loaded here.
    // Passport is create-only.
    // -------------------------------------------------------

    const account =
      customer.accountId &&
        typeof customer.accountId === "object"
        ? customer.accountId
        : null;

    // sourceId belongs directly to Customer.
    const customerSourceId =
      customer?.sourceId?._id ||
      customer?.sourceId ||
      "";

    const customerNotes = Array.isArray(customer.note)
      ? customer.note
      : customer.note
        ? [customer.note]
        : [];

    const accountNotes = Array.isArray(account?.note)
      ? account.note
      : account?.note
        ? [account.note]
        : [];

    setPassportPreview(null);

    setForm({
      arFirstName: customer.arFirstName || "",
      arLastName: customer.arLastName || "",
      frFirstName: customer.frFirstName || "",
      frLastName: customer.frLastName || "",

      note: customerNotes,

      accountId:
        customer.accountId?._id ||
        customer.accountId ||
        "",

      sourceId: customerSourceId,

      programId:
        customer.programId?._id ||
        customer.programId ||
        "",

      programPrice: customer.programPrice ?? "",
      agreedPrice: customer.agreedPrice ?? "",

      // Passport deliberately ignored in EDIT mode.
      passportNumber: "",
      passportExpiryDate: "",
      passportFile: null,

      visaRequired: Boolean(customer.visaRequired),
      ticketRequired: Boolean(customer.ticketRequired),
      needsHousing: Boolean(customer.needsHousing),
      confirmed: Boolean(customer.confirmed),
    });

    setAccountMode(
      customer.accountId ? "existing" : "new",
    );

    // -------------------------------------------------------
    // SOURCE
    // -------------------------------------------------------

    setSourceMode("existing");

    setNewSource({
      type: "person",
      name: "",
      phone: "",
    });

    if (account) {
      setNewAccount({
        type: account.type === "solo" ? "solo" : "family",
        phone: account.phone || "",
        note: accountNotes,
      });
    } else {
      setNewAccount({
        type: "family",
        phone: "",
        note: [],
      });
    }
  }, [customer]);

  // =========================================================
  // CLEAN PASSPORT PREVIEW
  // =========================================================

  useEffect(() => {
    return () => {
      if (passportPreview) {
        URL.revokeObjectURL(passportPreview);
      }
    };
  }, [passportPreview]);

  // =========================================================
  // HELPERS
  // =========================================================

  const updateForm = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const updateNewAccount = (field, value) => {
    setNewAccount((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const updateNewSource = (field, value) => {
    setNewSource((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // =========================================================
  // PROGRAM
  // =========================================================

  const handleProgramChange = (value) => {
    const program = programs.find(
      (item) => String(item._id) === String(value),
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

    const price = program.price ?? "";

    setForm((prev) => ({
      ...prev,
      programId: value,
      programPrice: price,
      agreedPrice: price,
    }));
  };

  // =========================================================
  // SELECTED ACCOUNT / SOURCE
  // =========================================================

  const selectedAccount = accounts.find(
    (account) =>
      String(account._id) === String(form.accountId),
  );

  const currentSourceId = form.sourceId;

  const selectedSource = sources.find(
    (source) =>
      String(source._id) === String(currentSourceId),
  );

  const updateSource = (value) => {
    updateForm("sourceId", value);
  };

  // =========================================================
  // ACCOUNT HELPERS
  // =========================================================

  const getAccountTypeLabel = (account) => {
    if (!account) return "-";

    if (account.type === "solo") {
      return "فردي";
    }

    if (account.type === "family") {
      return "عائلي";
    }

    return "-";
  };

  const getResponsibleName = (account) => {
    if (!account) return "-";

    const responsible = account.responsibleCustomerId;

    if (account.type === "solo" && !responsible) {
      return "المعتمر نفسه";
    }

    if (account.type === "family" && !responsible) {
      return "لا يوجد مسؤول";
    }

    if (!responsible) {
      return "-";
    }

    const arName = [
      responsible.arFirstName,
      responsible.arLastName,
    ]
      .filter(Boolean)
      .join(" ");

    const frName = [
      responsible.frFirstName,
      responsible.frLastName,
    ]
      .filter(Boolean)
      .join(" ");

    return arName || frName || "-";
  };

  // =========================================================
  // PASSPORT FILE
  // CREATE ONLY
  // =========================================================

  const handlePassportFile = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      updateForm("passportFile", null);
      setPassportPreview(null);
      return;
    }

    if (passportPreview) {
      URL.revokeObjectURL(passportPreview);
    }

    updateForm("passportFile", file);

    const previewUrl = URL.createObjectURL(file);

    setPassportPreview(previewUrl);
  };

  const removePassportFile = () => {
    updateForm("passportFile", null);
    setPassportPreview(null);
  };

  // =========================================================
  // SOURCE VALIDATION
  // =========================================================

  const validateNewSource = async () => {
    const sourceName = String(newSource.name || "").trim();

    const sourceType = String(newSource.type || "")
      .trim()
      .toLowerCase();

    const sourcePhone = String(newSource.phone || "").trim();

    if (!["agency", "person"].includes(sourceType)) {
      await swalWarning(
        "نوع العميل غير صحيح",
        "يرجى اختيار نوع عميل صحيح.",
      );

      return null;
    }

    if (!sourceName) {
      await swalWarning(
        "اسم العميل مطلوب",
        "يرجى إدخال اسم العميل.",
      );

      return null;
    }

    return {
      type: sourceType,
      name: sourceName,
      phone: sourcePhone,
    };
  };

  // =========================================================
  // CHECK OLD ACCOUNT PAYMENTS
  // =========================================================

  const checkAccountPaymentsBeforeMove = async () => {
    if (!isEdit || !customerId) {
      return true;
    }

    const originalAccountId =
      customer?.accountId?._id ||
      customer?.accountId ||
      "";

    if (!originalAccountId) {
      return true;
    }

    let accountChanged = false;

    if (accountMode === "existing") {
      const targetAccountId = form.accountId || "";

      accountChanged =
        Boolean(targetAccountId) &&
        String(originalAccountId) !== String(targetAccountId);
    }

    if (accountMode === "new") {
      accountChanged = true;
    }

    if (!accountChanged) {
      return true;
    }

    const response = await api.get(
      `/payments/account/${originalAccountId}/check`,
    );

    const hasPayments = Boolean(response.data?.hasPayments);
    const paymentCount = Number(response.data?.paymentCount || 0);

    if (!hasPayments) {
      return true;
    }

    const result = await swalConfirm(
      "الحساب يحتوي على دفعات",
      paymentCount > 0
        ? `يوجد ${paymentCount} دفعة. ستبقى في الحساب الحالي. هل تريد المتابعة؟`
        : "ستبقى الدفعات في الحساب الحالي. هل تريد المتابعة؟",
    );

    if (!result.isConfirmed) {
      return false;
    }

    return true;
  };

  // =========================================================
  // REQUIRED FIELDS VALIDATION
  // =========================================================

  const validateRequiredFields = async () => {
    // -------------------------------------------------------
    // REQUIRED NAMES
    // -------------------------------------------------------

    const requiredNames = [
      {
        field: "arFirstName",
        label: "الاسم الشخصي بالعربية",
      },
      {
        field: "arLastName",
        label: "النسب بالعربية",
      },
      {
        field: "frFirstName",
        label: "الاسم الشخصي بالفرنسية",
      },
      {
        field: "frLastName",
        label: "النسب بالفرنسية",
      },
    ];

    const missingNames = requiredNames.filter(
      ({ field }) => !String(form[field] || "").trim(),
    );

    if (missingNames.length > 0) {
      await swalWarning(
        "الاسم الكامل مطلوب",
        `يرجى إدخال جميع الأسماء التالية:\n${missingNames
          .map(({ label }) => `• ${label}`)
          .join("\n")}`,
      );

      return false;
    }

    // -------------------------------------------------------
    // ACCOUNT REQUIRED
    // -------------------------------------------------------

    if (accountMode === "existing" && !form.accountId) {
      await swalWarning(
        "الحساب مطلوب",
        "يرجى اختيار حساب موجود أو إنشاء حساب جديد.",
      );

      return false;
    }

    if (
      accountMode === "new" &&
      !["solo", "family"].includes(newAccount.type)
    ) {
      await swalWarning(
        "نوع الحساب مطلوب",
        "يرجى اختيار نوع الحساب.",
      );

      return false;
    }

    // -------------------------------------------------------
    // SOURCE REQUIRED
    // -------------------------------------------------------

    if (sourceMode === "existing" && !form.sourceId) {
      await swalWarning(
        "العميل مطلوب",
        "يرجى اختيار عميل موجود أو إضافة عميل جديد.",
      );

      return false;
    }

    if (sourceMode === "new") {
      const sourceName = String(newSource.name || "").trim();

      const sourceType = String(newSource.type || "")
        .trim()
        .toLowerCase();

      if (!sourceName) {
        await swalWarning(
          "اسم العميل مطلوب",
          "يرجى إدخال اسم العميل.",
        );

        return false;
      }

      if (!["agency", "person"].includes(sourceType)) {
        await swalWarning(
          "نوع العميل مطلوب",
          "يرجى اختيار شخص أو وكالة.",
        );

        return false;
      }
    }

    // -------------------------------------------------------
    // PROGRAM REQUIRED
    // -------------------------------------------------------

    if (!form.programId) {
      await swalWarning(
        "البرنامج مطلوب",
        "يرجى اختيار برنامج للمعتمر.",
      );

      return false;
    }

    // -------------------------------------------------------
    // PROGRAM PRICE REQUIRED
    // -------------------------------------------------------

    const programPriceInput = String(
      form.programPrice ?? "",
    ).trim();

    if (programPriceInput === "") {
      await swalWarning(
        "ثمن البرنامج مطلوب",
        "يرجى إدخال ثمن البرنامج.",
      );

      return false;
    }

    const programPrice = Number(programPriceInput);

    if (
      !Number.isFinite(programPrice) ||
      programPrice < 0
    ) {
      await swalWarning(
        "ثمن البرنامج غير صحيح",
        "يرجى إدخال ثمن صحيح أكبر من أو يساوي صفرًا.",
      );

      return false;
    }

    // -------------------------------------------------------
    // AGREED PRICE REQUIRED
    // -------------------------------------------------------

    const agreedPriceInput = String(
      form.agreedPrice ?? "",
    ).trim();

    if (agreedPriceInput === "") {
      await swalWarning(
        "الثمن المتفق عليه مطلوب",
        "يرجى إدخال الثمن المتفق عليه.",
      );

      return false;
    }

    const agreedPrice = Number(agreedPriceInput);

    if (
      !Number.isFinite(agreedPrice) ||
      agreedPrice < 0
    ) {
      await swalWarning(
        "الثمن المتفق عليه غير صحيح",
        "يرجى إدخال ثمن صحيح أكبر من أو يساوي صفرًا.",
      );

      return false;
    }

    return true;
  };

  // =========================================================
  // SAVE
  // =========================================================

  const save = async () => {
    if (saving) return;

    // =======================================================
    // REQUIRED FIELDS
    // =======================================================

    const requiredFieldsValid = await validateRequiredFields();

    if (!requiredFieldsValid) {
      return;
    }

    // =======================================================
    // PASSPORT VALIDATION
    // CREATE ONLY
    // Keep original all-or-nothing behavior.
    // =======================================================

    if (!isEdit) {
      const passportNumber = String(
        form.passportNumber || "",
      ).trim();

      const passportExpiryDate = String(
        form.passportExpiryDate || "",
      ).trim();

      const hasPassportNumber = Boolean(passportNumber);
      const hasPassportExpiry = Boolean(passportExpiryDate);
      const hasPassportImage = Boolean(form.passportFile);

      const passportPartsCount = [
        hasPassportNumber,
        hasPassportExpiry,
        hasPassportImage,
      ].filter(Boolean).length;

      if (passportPartsCount > 0 && passportPartsCount < 3) {
        await swalWarning(
          "معلومات الجواز غير مكتملة",
          "يجب إدخال رقم الجواز وتاريخ الانتهاء وصورة الجواز معًا.",
        );

        return;
      }
    }

    try {
      setSaving(true);

      // =====================================================
      // CHECK OLD ACCOUNT PAYMENTS BEFORE ANY SAVE
      // =====================================================

      const canContinue =
        await checkAccountPaymentsBeforeMove();

      if (!canContinue) {
        return;
      }

      const payload = {};

      // =====================================================
      // CUSTOMER INFO
      // =====================================================

      const customerNotes = Array.isArray(form.note)
        ? form.note
          .filter((note) => typeof note === "string")
          .map((note) => note.trim())
          .filter(Boolean)
        : typeof form.note === "string" && form.note.trim()
          ? [form.note.trim()]
          : [];

      const customerFields = [
        "arFirstName",
        "arLastName",
        "frFirstName",
        "frLastName",
      ];

      customerFields.forEach((field) => {
        const value = form[field];

        if (typeof value === "string" && value.trim()) {
          payload[field] = value.trim();
        }
      });

      payload.note = customerNotes;

      // =====================================================
      // SOURCE
      // =====================================================

      if (sourceMode === "existing") {
        payload.sourceId = form.sourceId
          ? String(form.sourceId)
          : null;
      } else {
        const sourceData = await validateNewSource();

        if (!sourceData) {
          setSaving(false);
          return;
        }

        payload.newSource = sourceData;
      }

      // =====================================================
      // CREATE ONLY
      // =====================================================

      if (!isEdit) {
        payload.tripId = tripId;
        payload.roomId = room?._id || null;
      }

      // =====================================================
      // PROGRAM AND PRICES
      // Both prices are required and validated above.
      // =====================================================

      payload.programId = String(form.programId);

      payload.programPrice = Number(form.programPrice);
      payload.agreedPrice = Number(form.agreedPrice);

      // =====================================================
      // REQUIREMENTS
      // =====================================================

      payload.visaRequired = Boolean(form.visaRequired);
      payload.ticketRequired = Boolean(form.ticketRequired);
      payload.needsHousing = Boolean(form.needsHousing);

      // =====================================================
      // CONFIRMATION
      // =====================================================

      payload.confirmed = Boolean(form.confirmed);

      // =====================================================
      // ACCOUNT
      // =====================================================

      if (accountMode === "existing") {
        payload.accountId = form.accountId;
      } else {
        payload.createAccount = true;

        const accountNotes = Array.isArray(newAccount.note)
          ? newAccount.note
            .filter((note) => typeof note === "string")
            .map((note) => note.trim())
            .filter(Boolean)
          : typeof newAccount.note === "string" &&
            newAccount.note.trim()
            ? [newAccount.note.trim()]
            : [];

        payload.account = {
          type: newAccount.type,
          phone: String(newAccount.phone || "").trim(),
          note: accountNotes,
        };
      }

      // =====================================================
      // PASSPORT
      // CREATE ONLY
      // =====================================================

      let passportNumber = "";
      let passportExpiryDate = "";
      let hasPassportData = false;

      if (!isEdit) {
        passportNumber = String(
          form.passportNumber || "",
        ).trim();

        passportExpiryDate = String(
          form.passportExpiryDate || "",
        ).trim();

        hasPassportData = Boolean(
          passportNumber &&
          passportExpiryDate &&
          form.passportFile,
        );

        if (hasPassportData) {
          payload.passport = {
            number: passportNumber,
            expiryDate: passportExpiryDate,
          };
        }
      }

      // =====================================================
      // CUSTOMER REQUEST
      // =====================================================

      const response = isEdit
        ? await api.put(
          `/customers/${customerId}`,
          payload,
        )
        : await api.post(
          "/customers",
          payload,
        );

      const savedCustomer =
        response.data?.customer ||
        response.data?.data ||
        response.data;

      const savedCustomerId =
        savedCustomer?._id || customerId;

      if (!savedCustomerId) {
        throw new Error("Customer ID was not returned.");
      }

      // =====================================================
      // PASSPORT
      // CREATE ONLY
      // =====================================================

      if (!isEdit && hasPassportData) {
        let passportId =
          savedCustomer?.passportId?._id ||
          savedCustomer?.passportId ||
          "";

        // ---------------------------------------------------
        // CREATE PASSPORT
        // ---------------------------------------------------

        if (!passportId) {
          const passportResponse = await api.post(
            "/passports",
            {
              customerId: savedCustomerId,
              number: passportNumber,
              expiryDate: passportExpiryDate || null,
              image: "",
              note: "",
            },
          );

          const createdPassport =
            passportResponse.data?.passport ||
            passportResponse.data?.data ||
            passportResponse.data;

          passportId = createdPassport?._id || "";

          if (!passportId) {
            throw new Error("Passport ID was not returned.");
          }

          // Attach passport to customer.
          await api.put(
            `/customers/${savedCustomerId}`,
            {
              passportId,
            },
          );
        }

        // ---------------------------------------------------
        // UPLOAD IMAGE
        // ---------------------------------------------------

        if (form.passportFile && passportId) {
          const formData = new FormData();

          formData.append("file", form.passportFile);

          await api.post(
            `/documents/passport/${passportId}/file`,
            formData,
            {
              headers: {
                "Content-Type": "multipart/form-data",
              },
            },
          );
        }
      }

      // =====================================================
      // INVALIDATE
      // =====================================================

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["customers"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["accounts"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["sources"],
        }),
      ]);

      // =====================================================
      // SUCCESS
      // =====================================================

      await swalSuccess(
        isEdit
          ? "تم حفظ التعديلات"
          : "تم إضافة المعتمر",
      );

      close();
    } catch (error) {
      console.error("SAVE CUSTOMER ERROR:", error);

      const errors = error.response?.data?.errors;

      let text =
        error.response?.data?.message ||
        "حدث خطأ أثناء حفظ البيانات.";

      if (errors && typeof errors === "object") {
        text = Object.entries(errors)
          .map(([field, message]) => `${field}: ${message}`)
          .join("\n");
      }

      await swalError("خطأ", text);
    } finally {
      setSaving(false);
    }
  };

  // =========================================================
  // ROOM
  // =========================================================

  const capacity = Number(room?.capacity || 0);

  const occupied = room?.customers?.length || 0;

  const isFull = capacity > 0 && occupied >= capacity;

  // =========================================================
  // STYLES
  // =========================================================

  const inputClass =
    "h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50 disabled:cursor-not-allowed disabled:bg-slate-50";

  const labelClass =
    "mb-2 block text-xs font-bold text-slate-600";

  // =========================================================
  // RETURN
  // =========================================================

  return {
    isEdit,
    saving,

    // ACCOUNT
    accountMode,
    setAccountMode,
    newAccount,
    updateNewAccount,
    accounts,
    accountsLoading,
    selectedAccount,
    getAccountTypeLabel,
    getResponsibleName,

    // SOURCE
    sourceMode,
    setSourceMode,
    newSource,
    updateNewSource,
    sources,
    sourcesLoading,
    selectedSource,
    currentSourceId,
    updateSource,

    // FORM
    form,
    updateForm,

    // PROGRAM
    programs,
    programsLoading,
    handleProgramChange,

    // PASSPORT
    passportPreview,
    handlePassportFile,
    removePassportFile,

    // SAVE
    save,

    // ROOM
    capacity,
    occupied,
    isFull,

    // STYLES
    inputClass,
    labelClass,

    // PAGINATION
    currentPage,
    totalPages,
    previousPage,
    nextPage,
  };
}
