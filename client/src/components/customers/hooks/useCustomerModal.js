import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Swal from "sweetalert2";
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

    // Create-only passport fields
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
    //
    // Passport is intentionally NOT loaded here.
    // Passport is create-only.
    // -------------------------------------------------------

    const account =
      customer.accountId &&
        typeof customer.accountId === "object"
        ? customer.accountId
        : null;

    // sourceId belongs directly to Customer.
    //
    // It can be:
    //
    // customer.sourceId = ObjectId
    //
    // or populated:
    //
    // customer.sourceId = {
    //   _id,
    //   type,
    //   name,
    //   phone
    // }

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

      programPrice:
        customer.programPrice ?? "",

      agreedPrice:
        customer.agreedPrice ?? "",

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
    //
    // Always start edit mode with the existing source.
    // User can switch to "new" manually.
    // -------------------------------------------------------

    setSourceMode("existing");

    setNewSource({
      type: "person",
      name: "",
      phone: "",
    });

    if (account) {
      setNewAccount({
        type:
          account.type === "solo"
            ? "solo"
            : "family",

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
      String(account._id) ===
      String(form.accountId),
  );

  const currentSourceId = form.sourceId;

  const selectedSource = sources.find(
    (source) =>
      String(source._id) ===
      String(currentSourceId),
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

    const responsible =
      account.responsibleCustomerId;

    if (
      account.type === "solo" &&
      !responsible
    ) {
      return "المعتمر نفسه";
    }

    if (
      account.type === "family" &&
      !responsible
    ) {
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

    const previewUrl =
      URL.createObjectURL(file);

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
    const sourceName = String(
      newSource.name || "",
    ).trim();

    const sourceType = String(
      newSource.type || "",
    )
      .trim()
      .toLowerCase();

    const sourcePhone = String(
      newSource.phone || "",
    ).trim();

    if (
      !["agency", "person"].includes(
        sourceType,
      )
    ) {
      await Swal.fire({
        icon: "warning",
        title: "نوع العميل غير صحيح",
        text: "يرجى اختيار نوع عميل صحيح.",
        confirmButtonText: "حسنًا",
      });

      return null;
    }

    if (!sourceName) {
      await Swal.fire({
        icon: "warning",
        title: "اسم العميل مطلوب",
        text: "يرجى إدخال اسم العميل.",
        confirmButtonText: "حسنًا",
      });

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

    // -------------------------------------------------------
    // ORIGINAL / CURRENT ACCOUNT
    // -------------------------------------------------------

    const originalAccountId =
      customer?.accountId?._id ||
      customer?.accountId ||
      "";

    if (!originalAccountId) {
      return true;
    }

    // -------------------------------------------------------
    // DETERMINE IF ACCOUNT IS ACTUALLY CHANGING
    // -------------------------------------------------------

    let accountChanged = false;

    // Existing account -> another existing account
    if (accountMode === "existing") {
      const targetAccountId =
        form.accountId || "";

      accountChanged =
        Boolean(targetAccountId) &&
        String(originalAccountId) !==
        String(targetAccountId);
    }

    // Existing account -> new account
    if (accountMode === "new") {
      accountChanged = true;
    }

    // Nothing changed
    if (!accountChanged) {
      return true;
    }

    // -------------------------------------------------------
    // CHECK PAYMENTS
    // -------------------------------------------------------

    const response = await api.get(
      `/payments/account/${originalAccountId}/check`,
    );

    const hasPayments =
      Boolean(response.data?.hasPayments);

    const paymentCount =
      Number(response.data?.paymentCount || 0);

    // -------------------------------------------------------
    // NO PAYMENTS
    // -------------------------------------------------------

    if (!hasPayments) {
      return true;
    }

    // -------------------------------------------------------
    // PAYMENTS EXIST
    // -------------------------------------------------------

    const result = await Swal.fire({
      icon: "warning",

      title: "الحساب الحالي يحتوي على دفعات",

      text:
        paymentCount > 0
          ? `هذا الحساب يحتوي على ${paymentCount} دفعة. إذا قمت بنقل المعتمر إلى الحساب الجديد، ستبقى الدفعات الحالية مرتبطة بالحساب الحالي ولن يتم نقلها إلى الحساب الجديد. هل تريد المتابعة؟`
          : "هذا الحساب يحتوي على دفعات. إذا قمت بنقل المعتمر إلى الحساب الجديد، ستبقى الدفعات الحالية مرتبطة بالحساب الحالي ولن يتم نقلها إلى الحساب الجديد. هل تريد المتابعة؟",

      showCancelButton: true,

      confirmButtonText: "متابعة",

      cancelButtonText: "إلغاء",

      reverseButtons: true,

      focusCancel: true,

      allowOutsideClick: false,
    });

    // -------------------------------------------------------
    // CANCEL
    // -------------------------------------------------------

    if (!result.isConfirmed) {
      return false;
    }

    // -------------------------------------------------------
    // CONTINUE
    // -------------------------------------------------------

    return true;
  };

  // =========================================================
  // SAVE
  // =========================================================

  const save = async () => {
    if (saving) return;

    // =======================================================
    // PASSPORT VALIDATION
    // CREATE ONLY
    // =======================================================

    if (!isEdit) {
      const passportNumber = String(
        form.passportNumber || "",
      ).trim();

      const passportExpiryDate = String(
        form.passportExpiryDate || "",
      ).trim();

      const hasPassportNumber =
        Boolean(passportNumber);

      const hasPassportExpiry =
        Boolean(passportExpiryDate);

      const hasPassportImage =
        Boolean(form.passportFile);

      const passportPartsCount = [
        hasPassportNumber,
        hasPassportExpiry,
        hasPassportImage,
      ].filter(Boolean).length;

      if (
        passportPartsCount > 0 &&
        passportPartsCount < 3
      ) {
        await Swal.fire({
          icon: "warning",
          title: "معلومات الجواز غير مكتملة",
          text: "يجب إدخال رقم الجواز وتاريخ انتهاء الصلاحية وصورة الجواز معًا.",
          confirmButtonText: "حسنًا",
        });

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

      const customerNotes =
        Array.isArray(form.note)
          ? form.note
            .filter(
              (note) =>
                typeof note === "string",
            )
            .map((note) => note.trim())
            .filter(Boolean)
          : typeof form.note === "string" &&
            form.note.trim()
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

        if (
          typeof value === "string" &&
          value.trim()
        ) {
          payload[field] = value.trim();
        }
      });

      payload.note = customerNotes;

      // =====================================================
      // SOURCE
      // =====================================================
      //
      // EXISTING:
      //   send sourceId
      //
      // NEW:
      //   send newSource
      //
      // This works for BOTH create and edit.
      //
      // IMPORTANT:
      // We do NOT send the old sourceId when creating
      // a new source during EDIT mode.
      // =====================================================

      if (sourceMode === "existing") {
        payload.sourceId = form.sourceId
          ? String(form.sourceId)
          : null;
      } else {
        const sourceData =
          await validateNewSource();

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

        payload.roomId =
          room?._id || null;
      }

      // =====================================================
      // PROGRAM
      // =====================================================

      payload.programId =
        form.programId || null;

      const programPrice = Number(
        form.programPrice,
      );

      const agreedPrice = Number(
        form.agreedPrice,
      );

      payload.programPrice =
        Number.isFinite(programPrice) &&
          programPrice >= 0
          ? programPrice
          : isEdit
            ? null
            : undefined;

      payload.agreedPrice =
        Number.isFinite(agreedPrice) &&
          agreedPrice >= 0
          ? agreedPrice
          : isEdit
            ? null
            : undefined;

      // =====================================================
      // REQUIREMENTS
      // =====================================================

      payload.visaRequired = Boolean(
        form.visaRequired,
      );

      payload.ticketRequired = Boolean(
        form.ticketRequired,
      );

      payload.needsHousing = Boolean(
        form.needsHousing,
      );

      // =====================================================
      // CONFIRMATION
      // =====================================================

      payload.confirmed = Boolean(
        form.confirmed,
      );

      // =====================================================
      // ACCOUNT
      // =====================================================

      if (accountMode === "existing") {
        payload.accountId =
          form.accountId ||
          (isEdit ? null : undefined);
      } else {
        payload.createAccount = true;

        const accountNotes =
          Array.isArray(newAccount.note)
            ? newAccount.note
              .filter(
                (note) =>
                  typeof note === "string",
              )
              .map((note) => note.trim())
              .filter(Boolean)
            : typeof newAccount.note ===
              "string" &&
              newAccount.note.trim()
              ? [newAccount.note.trim()]
              : [];

        payload.account = {
          type: newAccount.type,

          phone: String(
            newAccount.phone || "",
          ).trim(),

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
            expiryDate:
              passportExpiryDate,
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
        savedCustomer?._id ||
        customerId;

      if (!savedCustomerId) {
        throw new Error(
          "Customer ID was not returned.",
        );
      }

      // =====================================================
      // PASSPORT
      // CREATE ONLY
      // =====================================================

      if (
        !isEdit &&
        hasPassportData
      ) {
        let passportId =
          savedCustomer?.passportId?._id ||
          savedCustomer?.passportId ||
          "";

        // ---------------------------------------------------
        // CREATE PASSPORT
        // ---------------------------------------------------

        if (!passportId) {
          const passportResponse =
            await api.post(
              "/passports",
              {
                customerId:
                  savedCustomerId,

                number: passportNumber,

                expiryDate:
                  passportExpiryDate ||
                  null,

                image: "",

                note: "",
              },
            );

          const createdPassport =
            passportResponse.data
              ?.passport ||
            passportResponse.data?.data ||
            passportResponse.data;

          passportId =
            createdPassport?._id || "";

          if (!passportId) {
            throw new Error(
              "Passport ID was not returned.",
            );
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

        if (
          form.passportFile &&
          passportId
        ) {
          const formData =
            new FormData();

          formData.append(
            "file",
            form.passportFile,
          );

          await api.post(
            `/documents/passport/${passportId}/file`,
            formData,
            {
              headers: {
                "Content-Type":
                  "multipart/form-data",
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

      await Swal.fire({
        icon: "success",

        title: isEdit
          ? "تم حفظ التعديلات"
          : "تم إضافة المعتمر",

        timer: 1300,

        showConfirmButton: false,
      });

      close();
    } catch (error) {
      console.error(
        "SAVE CUSTOMER ERROR:",
        error,
      );

      const errors =
        error.response?.data?.errors;

      let text =
        error.response?.data?.message ||
        "حدث خطأ أثناء حفظ البيانات.";

      if (
        errors &&
        typeof errors === "object"
      ) {
        text = Object.entries(errors)
          .map(
            ([field, message]) =>
              `${field}: ${message}`,
          )
          .join("\n");
      }

      await Swal.fire({
        icon: "error",
        title: "خطأ",
        text,
      });
    } finally {
      setSaving(false);
    }
  };

  // =========================================================
  // ROOM
  // =========================================================

  const capacity = Number(
    room?.capacity || 0,
  );

  const occupied =
    room?.customers?.length || 0;

  const isFull =
    capacity > 0 &&
    occupied >= capacity;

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

    // -------------------------------------------------------
    // ACCOUNT
    // -------------------------------------------------------

    accountMode,
    setAccountMode,

    newAccount,
    updateNewAccount,

    accounts,
    accountsLoading,

    selectedAccount,

    getAccountTypeLabel,
    getResponsibleName,

    // -------------------------------------------------------
    // SOURCE
    // -------------------------------------------------------

    sourceMode,
    setSourceMode,

    newSource,
    updateNewSource,

    sources,
    sourcesLoading,

    selectedSource,

    currentSourceId,
    updateSource,

    // -------------------------------------------------------
    // FORM
    // -------------------------------------------------------

    form,
    updateForm,

    // -------------------------------------------------------
    // PROGRAM
    // -------------------------------------------------------

    programs,
    programsLoading,

    handleProgramChange,

    // -------------------------------------------------------
    // PASSPORT
    // CREATE ONLY
    // -------------------------------------------------------

    passportPreview,
    handlePassportFile,
    removePassportFile,

    // -------------------------------------------------------
    // SAVE
    // -------------------------------------------------------

    save,

    // -------------------------------------------------------
    // ROOM
    // -------------------------------------------------------

    capacity,
    occupied,
    isFull,

    // -------------------------------------------------------
    // STYLES
    // -------------------------------------------------------

    inputClass,
    labelClass,

    // -------------------------------------------------------
    // PAGINATION
    // -------------------------------------------------------

    currentPage,
    totalPages,
    previousPage,
    nextPage,
  };
}