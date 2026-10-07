import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { swalError } from "../../../utils/swal";

import api from "../../../api";

import {
  getId,
  getFileUrl,
  getPassportStatus,
  getVisaStatus,
  getTicketStatus,
  getPassportExpiryInfo,
} from "../utils/documentUtils";

export default function useCustomerDocuments({ customer }) {
  const queryClient = useQueryClient();

  // =====================================================
  // STATES
  // =====================================================

  const [savingType, setSavingType] = useState(null);

  const [savingConfirmed, setSavingConfirmed] = useState(false);

  const [preview, setPreview] = useState(null);

  // =====================================================
  // PASSPORT FORM
  // =====================================================

  const [showPassportForm, setShowPassportForm] = useState(false);

  const [passportNumberInput, setPassportNumberInput] = useState("");

  const [passportExpiryDateInput, setPassportExpiryDateInput] = useState("");

  const [passportFile, setPassportFile] = useState(null);

  const [passportFormError, setPassportFormError] = useState("");

  // =====================================================
  // FILE INPUTS
  // =====================================================

  const passportInputRef = useRef(null);
  const visaInputRef = useRef(null);
  const ticketInputRef = useRef(null);

  // =====================================================
  // DOCUMENTS
  // =====================================================

  const passport = customer?.passportId;
  const visa = customer?.visaId;
  const ticket = customer?.ticketId;

  // =====================================================
  // STATUS
  // =====================================================

  const passportStatus = getPassportStatus(customer);
  const visaStatus = getVisaStatus(customer);
  const ticketStatus = getTicketStatus(customer);
  const passportExpiryInfo = getPassportExpiryInfo(
    passport?.expiryDate,
  );

  // =====================================================
  // TRIP ID
  // =====================================================

  const tripId =
    customer?.tripId?._id ||
    customer?.tripId ||
    customer?.trip?._id ||
    customer?.trip;

  // =====================================================
  // UPDATE CUSTOMER CACHE
  // =====================================================

  const updateCustomerCache = (customerId, updates) => {
    if (!tripId || !customerId) {
      return;
    }

    const updateCache = (oldData) => {
      if (!Array.isArray(oldData)) {
        return oldData;
      }

      return oldData.map((hotel) => ({
        ...hotel,

        rooms: (hotel?.rooms || []).map((room) => ({
          ...room,

          customers: (room?.customers || []).map((item) => {
            if (String(item?._id) !== String(customerId)) {
              return item;
            }

            return {
              ...item,
              ...updates,
            };
          }),
        })),
      }));
    };

    queryClient.setQueryData(["customers", String(tripId)], updateCache);

    queryClient.setQueryData(["customers", tripId], updateCache);
  };

  // =====================================================
  // INVALIDATE CUSTOMER
  // =====================================================

  const refreshCustomerData = async () => {
    if (!tripId) {
      return;
    }

    await queryClient.invalidateQueries({
      queryKey: ["customers", String(tripId)],
    });

    await queryClient.invalidateQueries({
      queryKey: ["customers", tripId],
    });
  };

  // =====================================================
  // EXTRACT UPLOADED DOCUMENT
  // =====================================================

  const getUploadedDocument = (responseData, fallbackDocument) => {
    if (!responseData) {
      return fallbackDocument;
    }

    const uploadedDocument =
      responseData?.document ||
      responseData?.data ||
      responseData?.passport ||
      responseData?.visa ||
      responseData?.ticket ||
      responseData;

    if (
      uploadedDocument &&
      typeof uploadedDocument === "object" &&
      !Array.isArray(uploadedDocument)
    ) {
      return {
        ...(fallbackDocument || {}),
        ...uploadedDocument,
      };
    }

    return fallbackDocument;
  };

  // =====================================================
  // CONFIRMED
  // =====================================================

  const toggleConfirmed = async () => {
    if (savingConfirmed) {
      return;
    }

    const newConfirmed = !customer.confirmed;

    try {
      setSavingConfirmed(true);

      await api.put(`/customers/${customer._id}`, {
        confirmed: newConfirmed,
      });

      updateCustomerCache(customer._id, {
        confirmed: newConfirmed,
      });
    } catch (error) {
      console.error(
        "UPDATE CONFIRMED ERROR:",
        error.response?.data || error.message,
      );

      await swalError(
        "تعذر تحديث حالة التأكيد",
        error.response?.data?.message || "حدث خطأ أثناء تحديث حالة التأكيد",
      );
    } finally {
      setSavingConfirmed(false);
    }
  };

  // =====================================================
  // UPLOAD DOCUMENT FILE
  // =====================================================

  const uploadDocumentFile = async (type, documentId, file) => {
    if (!documentId) {
      throw new Error("معرّف الوثيقة غير موجود");
    }

    if (!file) {
      throw new Error("لم يتم اختيار ملف");
    }

    const formData = new FormData();

    formData.append("file", file);

    let endpoint;

    switch (type) {
      case "passport":
        endpoint = `/documents/passport/${documentId}/file`;
        break;

      case "visa":
        endpoint = `/documents/visa/${documentId}/file`;
        break;

      case "ticket":
        endpoint = `/documents/ticket/${documentId}/file`;
        break;

      default:
        throw new Error("نوع الوثيقة غير صحيح");
    }

    const response = await api.post(endpoint, formData);

    return response.data;
  };

  // =====================================================
  // OPEN PASSPORT FORM
  // =====================================================

  const openPassportForm = () => {
    if (savingType !== null) {
      return;
    }

    setPassportFormError("");

    // Existing passport
    if (passport) {
      setPassportNumberInput(passport?.number || "");

      setPassportExpiryDateInput(passport?.expiryDate || "");

      setPassportFile(null);

      if (passportInputRef.current) {
        passportInputRef.current.value = "";
      }

      setShowPassportForm(true);

      return;
    }

    // New passport
    setPassportNumberInput("");
    setPassportExpiryDateInput("");
    setPassportFile(null);

    if (passportInputRef.current) {
      passportInputRef.current.value = "";
    }

    setShowPassportForm(true);
  };

  // =====================================================
  // CLOSE PASSPORT FORM
  // =====================================================

  const closePassportForm = () => {
    if (savingType === "passport") {
      return;
    }

    setShowPassportForm(false);

    setPassportNumberInput("");
    setPassportExpiryDateInput("");
    setPassportFile(null);
    setPassportFormError("");

    if (passportInputRef.current) {
      passportInputRef.current.value = "";
    }
  };

  // =====================================================
  // SAVE PASSPORT
  // =====================================================

  const savePassport = async (file, passportNumber = "", expiryDate = "") => {
    try {
      setSavingType("passport");

      const cleanNumber = passportNumber.trim().toUpperCase();

      const cleanExpiryDate = expiryDate?.trim() || "";

      if (!cleanNumber) {
        throw new Error("رقم الجواز مطلوب");
      }

      let passportId = getId(passport);

      let currentPassport = passport;

      // =================================================
      // CREATE PASSPORT
      // =================================================

      if (!passportId) {
        if (!file) {
          throw new Error("يرجى اختيار ملف الجواز");
        }

        const response = await api.post("/passports", {
          customerId: customer._id,

          number: cleanNumber,

          expiryDate: cleanExpiryDate,

          image: "",

          note: "",
        });

        passportId =
          response.data?.passport?._id ||
          response.data?.data?._id ||
          response.data?._id;

        if (!passportId) {
          throw new Error("تم إنشاء الجواز لكن لم يتم إرجاع معرّف الجواز");
        }

        currentPassport = {
          _id: passportId,
          number: cleanNumber,
          expiryDate: cleanExpiryDate,
          image: "",
          note: "",
        };

        await api.put(`/customers/${customer._id}`, {
          passportId,
        });
      }

      // =================================================
      // UPDATE NUMBER / EXPIRY DATE
      // =================================================

      const oldNumber = passport?.number?.trim().toUpperCase() || "";

      const oldExpiryDate = passport?.expiryDate?.trim() || "";

      if (oldNumber !== cleanNumber || oldExpiryDate !== cleanExpiryDate) {
        const updateData = {
          number: cleanNumber,
          expiryDate: cleanExpiryDate,
        };

        const updateResponse = await api.put(
          `/passports/${passportId}`,
          updateData,
        );

        const updatedPassportFromApi =
          updateResponse.data?.passport ||
          updateResponse.data?.data ||
          updateResponse.data;

        currentPassport = {
          ...(currentPassport || {}),
          ...(updatedPassportFromApi || {}),
          _id: passportId,
          number: cleanNumber,
          expiryDate: cleanExpiryDate,
        };
      }

      // =================================================
      // UPLOAD NEW IMAGE ONLY IF SELECTED
      // =================================================

      let finalPassport = {
        ...(currentPassport || {}),
        _id: passportId,
        number: cleanNumber,
        expiryDate: cleanExpiryDate,
      };

      if (file) {
        const uploadResponse = await uploadDocumentFile(
          "passport",
          passportId,
          file,
        );

        const updatedPassport = getUploadedDocument(
          uploadResponse,
          finalPassport,
        );

        finalPassport = {
          ...finalPassport,
          ...updatedPassport,
          _id: passportId,
          number: cleanNumber,
          expiryDate: cleanExpiryDate,
        };
      }

      // =================================================
      // CACHE
      // =================================================

      updateCustomerCache(customer._id, {
        passportId: finalPassport,
      });

      // =================================================
      // REFRESH
      // =================================================

      await refreshCustomerData();

      // =================================================
      // CLOSE FORM
      // =================================================

      setShowPassportForm(false);

      setPassportNumberInput("");
      setPassportExpiryDateInput("");
      setPassportFile(null);
      setPassportFormError("");
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "حدث خطأ أثناء حفظ الجواز";

      setPassportFormError(message);

      await swalError("تعذر حفظ الجواز", message);
    } finally {
      setSavingType(null);
    }
  };

  // =====================================================
  // SUBMIT PASSPORT FORM
  // =====================================================

  const submitPassportForm = async (event) => {
    event.preventDefault();

    if (savingType !== null) {
      return;
    }

    setPassportFormError("");

    const cleanNumber = passportNumberInput.trim();

    const cleanExpiryDate = passportExpiryDateInput?.trim() || "";

    if (!cleanNumber) {
      setPassportFormError("يرجى إدخال رقم الجواز");

      return;
    }

    // Image is required only for a NEW passport.
    // When editing, the existing image can remain.
    if (!passport && !passportFile) {
      setPassportFormError("يرجى اختيار ملف الجواز");

      return;
    }

    await savePassport(passportFile, cleanNumber, cleanExpiryDate);
  };

  // =====================================================
  // SAVE VISA
  // =====================================================

  const saveVisa = async (file) => {
    try {
      setSavingType("visa");

      if (customer?.visaRequired === false) {
        throw new Error("التأشيرة غير مطلوبة لهذا المعتمر");
      }

      let visaId = getId(visa);

      let currentVisa = visa;

      // =================================================
      // CREATE
      // =================================================

      if (!visaId) {
        const response = await api.post("/visas", {
          customerId: customer._id,

          passportId: getId(passport),

          number: "",

          expiryDate: "",

          image: "",

          status: "approved",

          note: "",
        });

        visaId =
          response.data?.visa?._id ||
          response.data?.data?._id ||
          response.data?._id;

        if (!visaId) {
          throw new Error("تم إنشاء التأشيرة لكن لم يتم إرجاع معرّف التأشيرة");
        }

        currentVisa = {
          _id: visaId,

          customerId: customer._id,

          passportId: getId(passport),

          number: "",

          expiryDate: "",

          image: "",

          status: "approved",

          note: "",
        };

        await api.put(`/customers/${customer._id}`, {
          visaId,
        });
      }

      // =================================================
      // UPLOAD
      // =================================================

      const uploadResponse = await uploadDocumentFile("visa", visaId, file);

      const updatedVisa = getUploadedDocument(
        uploadResponse,
        currentVisa || {
          _id: visaId,
          status: "approved",
        },
      );

      const finalVisa = {
        ...(currentVisa || {}),
        ...updatedVisa,
        _id: visaId,
      };

      // =================================================
      // CACHE
      // =================================================

      updateCustomerCache(customer._id, {
        visaId: finalVisa,
      });

      await refreshCustomerData();
    } catch (error) {
      console.error("SAVE VISA ERROR:", error.response?.data || error.message);

      await swalError(
        "تعذر رفع التأشيرة",
        error.response?.data?.message ||
        error.message ||
        "حدث خطأ أثناء رفع التأشيرة",
      );
    } finally {
      setSavingType(null);
    }
  };

  // =====================================================
  // SAVE TICKET
  // =====================================================

  const saveTicket = async (file) => {
    try {
      setSavingType("ticket");

      if (customer?.ticketRequired === false) {
        throw new Error("التذكرة غير مطلوبة لهذا المعتمر");
      }

      const customerTripId = getId(customer?.tripId);

      if (!customerTripId) {
        throw new Error("لا يمكن إضافة التذكرة لأن العميل لا يملك رحلة");
      }

      let ticketId = getId(ticket);

      let currentTicket = ticket;

      // =================================================
      // CREATE
      // =================================================

      if (!ticketId) {
        const response = await api.post("/tickets", {
          customerId: customer._id,

          status: "approved",

          image: "",
        });

        ticketId =
          response.data?.ticket?._id ||
          response.data?.data?._id ||
          response.data?._id;

        if (!ticketId) {
          throw new Error("تم إنشاء التذكرة لكن لم يتم إرجاع معرّف التذكرة");
        }

        currentTicket = {
          _id: ticketId,

          customerId: customer._id,

          status: "approved",

          image: "",
        };

        await api.put(`/customers/${customer._id}`, {
          ticketId,
        });
      }

      // =================================================
      // UPLOAD
      // =================================================

      const uploadResponse = await uploadDocumentFile("ticket", ticketId, file);

      const updatedTicket = getUploadedDocument(
        uploadResponse,
        currentTicket || {
          _id: ticketId,
          status: "approved",
        },
      );

      const finalTicket = {
        ...(currentTicket || {}),
        ...updatedTicket,
        _id: ticketId,
      };

      // =================================================
      // CACHE
      // =================================================

      updateCustomerCache(customer._id, {
        ticketId: finalTicket,
      });

      await refreshCustomerData();
    } catch (error) {
      console.error(
        "SAVE TICKET ERROR:",
        error.response?.data || error.message,
      );

      await swalError(
        "تعذر رفع التذكرة",
        error.response?.data?.message ||
        error.message ||
        "حدث خطأ أثناء رفع التذكرة",
      );
    } finally {
      setSavingType(null);
    }
  };

  // =====================================================
  // FILE SELECTED
  // =====================================================

  const handleFileSelected = async (type, event) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) {
      return;
    }

    // =================================================
    // PASSPORT
    // =================================================

    if (type === "passport") {
      if (showPassportForm) {
        setPassportFile(file);
        setPassportFormError("");

        return;
      }

      // This is mainly a fallback.
      await savePassport(
        file,
        passport?.number || "",
        passport?.expiryDate || "",
      );

      return;
    }

    // =================================================
    // VISA
    // =================================================

    if (type === "visa") {
      await saveVisa(file);

      return;
    }

    // =================================================
    // TICKET
    // =================================================

    if (type === "ticket") {
      await saveTicket(file);
    }
  };

  // =====================================================
  // ADD DOCUMENT
  // =====================================================

  const addDocument = (type) => {
    if (savingType !== null) {
      return;
    }

    // =================================================
    // PASSPORT
    // =================================================

    if (type === "passport") {
      openPassportForm();

      return;
    }

    // =================================================
    // VISA
    // =================================================

    if (type === "visa") {
      if (customer?.visaRequired === false) {
        return;
      }

      visaInputRef.current?.click();

      return;
    }

    // =================================================
    // TICKET
    // =================================================

    if (type === "ticket") {
      if (customer?.ticketRequired === false) {
        return;
      }

      ticketInputRef.current?.click();
    }
  };

  // =====================================================
  // PREVIEW
  // =====================================================

  const openPreview = (type, image) => {
    if (!image) {
      return;
    }

    setPreview({
      type,
      url: getFileUrl(image),
    });
  };

  // =====================================================
  // CLOSE PREVIEW
  // =====================================================

  const closePreview = () => {
    setPreview(null);
  };

  // =====================================================
  // RETURN
  // =====================================================

  return {
    passport,
    visa,
    ticket,

    passportStatus,
    visaStatus,
    ticketStatus,
    passportExpiryInfo,

    savingType,
    savingConfirmed,

    // Passport form
    showPassportForm,

    passportNumberInput,
    passportExpiryDateInput,
    passportFile,
    passportFormError,

    setPassportNumberInput,
    setPassportExpiryDateInput,
    setPassportFile,
    setPassportFormError,

    // Inputs
    passportInputRef,
    visaInputRef,
    ticketInputRef,

    // Actions
    toggleConfirmed,
    handleFileSelected,
    addDocument,

    // Passport
    closePassportForm,
    submitPassportForm,

    // Preview
    preview,
    openPreview,
    closePreview,
  };
}
