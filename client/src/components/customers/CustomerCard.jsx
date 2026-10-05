import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import {
  UserRound,
  Check,
  CircleAlert,
  StickyNote,
  Loader2,
  MoreVertical,
  Pencil,
  Eye,
  BedDouble,
  Trash2,
  X,
  Plus,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import Swal from "sweetalert2";
import { createPortal } from "react-dom";

import DocumentStatus from "./DocumentStatus";
import PassportModal from "./PassportModal";
import DocumentPreview from "./DocumentPreview";
import CustomerModal from "./CustomerModal";
import CustomerInfoModal from "./CustomerInfoModal";
import CustomerTripRoomModal from "./CustomerTripRoomModal";

import useCustomerDocuments from "./hooks/useCustomerDocuments";

import {
  getCustomerPermissions,
  getCustomerNames,
  getCustomerCreatedByData,
  formatCustomerDateTime,
  normalizeCustomerNotes,
  updateCustomerNotesRequest,
  deleteCustomerRequest,
  getCustomerRequest,
} from "./hooks/useCustomers";

export default function CustomerCard({
  customer,
  room,
  hotelColors,
  isSelected = false,
  onToggleSelect,
  canSelect = false,
}) {
  const queryClient = useQueryClient();

  // =====================================================
  // PERMISSIONS
  // =====================================================

  const { canUpdateCustomer, canDeleteCustomer } =
    getCustomerPermissions(customer);

  // =====================================================
  // STATE
  // =====================================================

  const [showActions, setShowActions] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  const [infoCustomer, setInfoCustomer] = useState(null);
  const [loadingInfo, setLoadingInfo] = useState(false);

  const [showTripRoomModal, setShowTripRoomModal] = useState(false);

  const [deleting, setDeleting] = useState(false);

  const [isExpanded, setIsExpanded] = useState(false);

  // =====================================================
  // NOTES STATE
  // =====================================================

  const [showAddNoteModal, setShowAddNoteModal] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const [deletingNoteIndex, setDeletingNoteIndex] = useState(null);

  // =====================================================
  // DOCUMENTS
  // =====================================================

  const {
    passport,
    visa,
    ticket,

    passportExpiryInfo,

    savingType,
    savingConfirmed,

    showPassportForm,
    passportNumberInput,
    passportExpiryDateInput,
    passportFile,
    passportFormError,

    setPassportNumberInput,
    setPassportExpiryDateInput,
    setPassportFile,
    setPassportFormError,

    passportInputRef,
    visaInputRef,
    ticketInputRef,

    toggleConfirmed,
    handleFileSelected,
    addDocument,

    closePassportForm,
    submitPassportForm,

    preview,
    openPreview,
    closePreview,
  } = useCustomerDocuments({
    customer,
  });

  // =====================================================
  // CUSTOMER DATA
  // =====================================================

  const { fullArabicName, fullFrenchName } = getCustomerNames(customer);

  const sourceName =
    typeof customer?.sourceId === "object"
      ? customer?.sourceId?.name || ""
      : "";

  const { createdBy, createdByUsername } =
    getCustomerCreatedByData(customer);

  const createdAt = formatCustomerDateTime(customer?.createdAt);
  const updatedAt = formatCustomerDateTime(customer?.updatedAt);

  const customerNotes = normalizeCustomerNotes(customer);

  const isConfirmed = Boolean(customer?.confirmed);

  const isDocumentSaving = savingType !== null;

  // =====================================================
  // TRIP / ROOM
  // =====================================================

  const tripId =
    customer?.tripId?._id || customer?.tripId || "";

  /*
   * Housing:
   *
   * needsHousing === true
   *   -> housing is required
   *
   * room exists
   *   -> housing requirement is completed
   */
  const needsHousing = Boolean(customer?.needsHousing);
  const hasHousing = Boolean(room?._id || room);

  // =====================================================
  // BULK SELECTION
  // =====================================================

  const handleToggleSelect = (event) => {
    event.stopPropagation();

    if (!canSelect) {
      return;
    }

    if (typeof onToggleSelect !== "function") {
      return;
    }

    onToggleSelect(customer);
  };

  // =====================================================
  // ACTIONS
  // =====================================================

  const openEdit = () => {
    if (!canUpdateCustomer) {
      return;
    }

    setShowActions(false);
    setShowEditModal(true);
  };

  // =====================================================
  // OPEN CUSTOMER INFO
  // =====================================================

  const openInfo = async () => {
    setShowActions(false);

    if (!customer?._id) {
      return;
    }

    if (loadingInfo) {
      return;
    }

    try {
      setLoadingInfo(true);

      const fullCustomer = await getCustomerRequest(customer._id);

      if (!fullCustomer) {
        return;
      }

      setInfoCustomer(fullCustomer);
    } catch (error) {
      console.error("GET CUSTOMER INFO ERROR:", error);

      const data = error?.response?.data;

      await Swal.fire({
        icon: "error",
        title: "تعذر تحميل بيانات المعتمر",
        text:
          data?.message ||
          data?.error ||
          error?.message ||
          "حدث خطأ أثناء تحميل بيانات المعتمر.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563eb",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });
    } finally {
      setLoadingInfo(false);
    }
  };

  // =====================================================
  // CLOSE CUSTOMER INFO
  // =====================================================

  const closeInfo = () => {
    if (loadingInfo) {
      return;
    }

    setInfoCustomer(null);
  };

  // =====================================================
  // OPEN TRIP / ROOM
  // =====================================================

  const openTripRoom = () => {
    if (!canUpdateCustomer) {
      return;
    }

    setShowActions(false);
    setShowTripRoomModal(true);
  };

  // =====================================================
  // ADD NOTE MODAL
  // =====================================================

  const openAddNote = () => {
    if (!canUpdateCustomer) {
      return;
    }

    setNoteText("");
    setShowAddNoteModal(true);
  };

  const closeAddNote = () => {
    if (addingNote) {
      return;
    }

    setShowAddNoteModal(false);
    setNoteText("");
  };

  // =====================================================
  // ADD NOTE
  // =====================================================

  const addNote = async () => {
    if (!canUpdateCustomer) {
      return;
    }

    const trimmedNote = noteText.trim();

    if (!trimmedNote) {
      await Swal.fire({
        icon: "warning",
        title: "ملاحظة فارغة",
        text: "يرجى كتابة الملاحظة أولاً.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563eb",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });

      return;
    }

    if (addingNote) {
      return;
    }

    try {
      setAddingNote(true);

      await updateCustomerNotesRequest(customer._id, [
        ...customerNotes,
        trimmedNote,
      ]);

      await queryClient.invalidateQueries({
        queryKey: ["customers"],
      });

      setShowAddNoteModal(false);
      setNoteText("");

      await Swal.fire({
        icon: "success",
        title: "تمت إضافة الملاحظة",
        text: "تم حفظ الملاحظة بنجاح.",
        timer: 1200,
        showConfirmButton: false,
        customClass: {
          popup: "rounded-3xl",
        },
      });
    } catch (error) {
      console.error("ADD CUSTOMER NOTE ERROR:", error);

      const data = error?.response?.data;

      await Swal.fire({
        icon: "error",
        title: "تعذر إضافة الملاحظة",
        text:
          data?.message ||
          data?.error ||
          error?.message ||
          "حدث خطأ أثناء إضافة الملاحظة.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#ef4444",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });
    } finally {
      setAddingNote(false);
    }
  };

  // =====================================================
  // DELETE NOTE
  // =====================================================

  const deleteNote = async (index) => {
    if (!canUpdateCustomer) {
      return;
    }

    if (deletingNoteIndex !== null) {
      return;
    }

    const result = await Swal.fire({
      icon: "warning",
      title: "حذف الملاحظة؟",
      text: "هل تريد حذف هذه الملاحظة؟ لا يمكن التراجع عن هذا الإجراء.",
      showCancelButton: true,
      confirmButtonText: "نعم، حذف",
      cancelButtonText: "إلغاء",
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      reverseButtons: true,
      customClass: {
        popup: "rounded-3xl",
        confirmButton: "rounded-xl px-6 py-2.5",
        cancelButton: "rounded-xl px-6 py-2.5",
      },
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      setDeletingNoteIndex(index);

      const updatedNotes = customerNotes.filter(
        (_, noteIndex) => noteIndex !== index,
      );

      await updateCustomerNotesRequest(
        customer._id,
        updatedNotes,
      );

      await queryClient.invalidateQueries({
        queryKey: ["customers"],
      });

      await Swal.fire({
        icon: "success",
        title: "تم حذف الملاحظة",
        text: "تم حذف الملاحظة بنجاح.",
        timer: 1200,
        showConfirmButton: false,
        customClass: {
          popup: "rounded-3xl",
        },
      });
    } catch (error) {
      console.error("DELETE CUSTOMER NOTE ERROR:", error);

      const data = error?.response?.data;

      await Swal.fire({
        icon: "error",
        title: "تعذر حذف الملاحظة",
        text:
          data?.message ||
          data?.error ||
          error?.message ||
          "حدث خطأ أثناء حذف الملاحظة.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#ef4444",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });
    } finally {
      setDeletingNoteIndex(null);
    }
  };

  // =====================================================
  // DELETE CUSTOMER
  // =====================================================

  const deleteCustomer = async () => {
    if (!canDeleteCustomer) {
      return;
    }

    if (deleting) {
      return;
    }

    setShowActions(false);

    const result = await Swal.fire({
      icon: "warning",
      title: "حذف المعتمر؟",
      text: "سيتم حذف هذا المعتمر نهائياً. هذا الإجراء لا يمكن التراجع عنه.",
      showCancelButton: true,
      confirmButtonText: "نعم، حذف",
      cancelButtonText: "إلغاء",
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      reverseButtons: true,
      customClass: {
        popup: "rounded-3xl",
        confirmButton: "rounded-xl px-6 py-2.5",
        cancelButton: "rounded-xl px-6 py-2.5",
      },
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      setDeleting(true);

      await deleteCustomerRequest(customer._id);

      await queryClient.invalidateQueries({
        queryKey: ["customers"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["accounts"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["rooms"],
      });

      await Swal.fire({
        icon: "success",
        title: "تم حذف المعتمر",
        text: "تم حذف المعتمر بنجاح.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563eb",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });
    } catch (error) {
      console.error("DELETE CUSTOMER ERROR:", error);

      const data = error?.response?.data;

      await Swal.fire({
        icon: "error",
        title: "تعذر حذف المعتمر",
        text:
          data?.message ||
          data?.error ||
          error?.message ||
          "حدث خطأ أثناء حذف المعتمر.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563eb",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });
    } finally {
      setDeleting(false);
    }
  };

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <>
      {/* =====================================================
          HIDDEN FILE INPUTS
      ===================================================== */}

      <input
        ref={passportInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        className="hidden"
        onChange={(event) =>
          handleFileSelected("passport", event)
        }
      />

      <input
        ref={visaInputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(event) =>
          handleFileSelected("visa", event)
        }
      />

      <input
        ref={ticketInputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(event) =>
          handleFileSelected("ticket", event)
        }
      />

      {/* =====================================================
          CUSTOMER CARD
      ===================================================== */}

      <div
        dir="rtl"
        className={`
          group
          relative
          overflow-visible
          rounded-[20px]
          border
          ${isSelected
            ? "border-blue-400 bg-blue-50/70 shadow-[0_8px_26px_rgba(37,99,235,0.14)]"
            : "border-slate-200 bg-slate-50/80 shadow-[0_3px_14px_rgba(15,23,42,0.045)]"
          }
          transition-all
          duration-200
          hover:-translate-y-[1px]
          hover:border-blue-200
          hover:bg-white
          hover:shadow-[0_8px_24px_rgba(15,23,42,0.075)]
          ${showActions ? "z-[100]" : "z-0"}
        `}
      >
        {/* STATUS LINE */}

        <div
          className={`
            absolute
            right-0
            top-0
            h-full
            w-1
            rounded-r-[20px]
            ${isConfirmed ? "bg-emerald-500" : "bg-amber-400"}
          `}
        />

        {/* =====================================================
            SELECT
        ===================================================== */}

        {canSelect &&
          typeof onToggleSelect === "function" && (
            <button
              type="button"
              onClick={handleToggleSelect}
              aria-label={
                isSelected
                  ? "إلغاء تحديد المعتمر"
                  : "تحديد المعتمر"
              }
              title={
                isSelected
                  ? "إلغاء التحديد"
                  : "تحديد المعتمر"
              }
              className={`
                absolute
                right-2
                top-2
                z-20
                flex
                h-7
                w-7
                items-center
                justify-center
                rounded-lg
                border
                transition-all
                duration-200
                active:scale-95
                ${isSelected
                  ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-200"
                  : "border-slate-300 bg-white/95 text-transparent shadow-sm hover:border-blue-400 hover:bg-blue-50"
                }
              `}
            >
              <Check
                size={15}
                strokeWidth={3}
                className={
                  isSelected
                    ? "opacity-100"
                    : "opacity-0"
                }
              />
            </button>
          )}

        <div className="px-3.5 pb-3 pt-3.5">
          {/* =====================================================
              HEADER
          ===================================================== */}

          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 flex-col gap-0">
                <div className="flex min-w-0 items-center gap-2">
                  <UserRound
                    size={20}
                    strokeWidth={2}
                    className="shrink-0 text-slate-400"
                  />

                  <h4
                    className="
                      min-w-0
                      truncate
                      text-[15px]
                      font-extrabold
                      leading-6
                      text-slate-900
                    "
                    title={
                      fullArabicName || "معتمر بدون اسم"
                    }
                  >
                    {fullArabicName || "معتمر بدون اسم"}
                  </h4>
                </div>

                {fullFrenchName && (
                  <p
                    dir="ltr"
                    className="
                      min-w-0
                      truncate
                      text-[15px]
                      font-extrabold
                      leading-6
                      text-slate-900
                    "
                    title={fullFrenchName}
                  >
                    {fullFrenchName}
                  </p>
                )}

                {sourceName && (
                  <p
                    className="
                      truncate
                      text-[13px]
                      font-medium
                      leading-5
                      text-slate-500
                    "
                    title={`العميل : ${sourceName}`}
                  >
                    العميل : {sourceName}
                  </p>
                )}

                {customerNotes.length > 0 && (
                  <span
                    className="
                      mt-1
                      inline-flex
                      w-fit
                      items-center
                      gap-1
                      rounded-full
                      border
                      border-amber-300
                      bg-amber-50
                      px-2.5
                      py-0.5
                      text-[11px]
                      font-bold
                      leading-4
                      text-amber-700
                      shadow-sm
                    "
                  >
                    <StickyNote
                      size={12}
                      strokeWidth={2.5}
                    />
                    {customerNotes.length}{" "}
                    {customerNotes.length === 1
                      ? "ملاحظة"
                      : "ملاحظات"}
                  </span>
                )}
              </div>

              {/* =====================================================
                  CREATED / UPDATED INFO
              ===================================================== */}

              <div
                className="
                  mt-0.5
                  flex
                  min-w-0
                  items-center
                  gap-x-2
                  overflow-hidden
                  whitespace-nowrap
                  text-[11px]
                  font-medium
                  text-slate-400
                "
              >
                {createdByUsername && (
                  <span className="min-w-0 truncate">
                    بواسطة{" "}
                    <span className="font-semibold text-slate-500">
                      {createdByUsername}
                    </span>

                    {createdBy?.agencyId?.name && (
                      <span className="font-semibold text-slate-400">
                        {" "}
                        ({createdBy.agencyId.name})
                      </span>
                    )}
                  </span>
                )}

                {createdAt && (
                  <>
                    {(createdByUsername || updatedAt) && (
                      <span className="shrink-0 text-slate-300">
                        •
                      </span>
                    )}

                    <span
                      className="shrink-0"
                      title={`تاريخ الإضافة: ${createdAt}`}
                    >
                      {createdAt}
                    </span>
                  </>
                )}

                {updatedAt && (
                  <>
                    {(createdByUsername || createdAt) && (
                      <span className="shrink-0 text-slate-300">
                        •
                      </span>
                    )}

                    <span
                      className="shrink-0"
                      title={`آخر تعديل: ${updatedAt}`}
                    >
                      تعديل {updatedAt}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* =====================================================
                CONFIRMED SWITCH
            ===================================================== */}

            {canUpdateCustomer && (
              <button
                type="button"
                onClick={toggleConfirmed}
                disabled={savingConfirmed}
                title={
                  isConfirmed
                    ? "إلغاء تأكيد المعتمر"
                    : "تأكيد المعتمر"
                }
                className={`
                  relative
                  mt-1
                  flex
                  h-6
                  w-11
                  shrink-0
                  items-center
                  rounded-full
                  p-1
                  transition-all
                  duration-200
                  ${isConfirmed
                    ? "bg-emerald-500"
                    : "bg-slate-200"
                  }
                  disabled:cursor-not-allowed
                  disabled:opacity-60
                `}
              >
                <span
                  className={`
                    flex
                    h-4
                    w-4
                    items-center
                    justify-center
                    rounded-full
                    bg-white
                    shadow-sm
                    transition-transform
                    duration-200
                    ${isConfirmed
                      ? "-translate-x-5"
                      : "translate-x-0"
                    }
                  `}
                >
                  {savingConfirmed ? (
                    <Loader2
                      size={9}
                      className="animate-spin text-slate-400"
                    />
                  ) : isConfirmed ? (
                    <Check
                      size={9}
                      strokeWidth={3}
                      className="text-emerald-500"
                    />
                  ) : null}
                </span>
              </button>
            )}

            {/* =====================================================
                EXPAND BUTTON
            ===================================================== */}

            <button
              type="button"
              onClick={() => {
                setIsExpanded((prev) => !prev);
                setShowActions(false);
              }}
              title={
                isExpanded
                  ? "تصغير البطاقة"
                  : "توسيع البطاقة"
              }
              aria-label={
                isExpanded
                  ? "تصغير البطاقة"
                  : "توسيع البطاقة"
              }
              className="
                mt-0.5
                flex
                h-7
                w-7
                shrink-0
                items-center
                justify-center
                rounded-lg
                text-slate-400
                transition-all
                hover:bg-blue-50
                hover:text-blue-600
                active:scale-95
              "
            >
              {isExpanded ? (
                <ChevronUp
                  size={17}
                  strokeWidth={2.5}
                />
              ) : (
                <ChevronDown
                  size={17}
                  strokeWidth={2.5}
                />
              )}
            </button>

            {/* =====================================================
                ACTIONS
            ===================================================== */}

            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() =>
                  setShowActions((prev) => !prev)
                }
                className="
                  flex
                  h-7
                  w-7
                  items-center
                  justify-center
                  rounded-lg
                  text-slate-400
                  transition
                  hover:bg-slate-100
                  hover:text-slate-700
                "
                title="الإجراءات"
              >
                <MoreVertical size={17} />
              </button>

              {showActions && (
                <>
                  <button
                    type="button"
                    aria-label="إغلاق القائمة"
                    className="
                      fixed
                      inset-0
                      z-[90]
                      cursor-default
                    "
                    onClick={() =>
                      setShowActions(false)
                    }
                  />

                  <div
                    className="
                      absolute
                      left-0
                      top-9
                      z-[100]
                      w-48
                      overflow-hidden
                      rounded-2xl
                      border
                      border-slate-200
                      bg-white
                      p-1.5
                      shadow-[0_15px_40px_rgba(15,23,42,0.14)]
                    "
                  >
                    {canUpdateCustomer && (
                      <button
                        type="button"
                        onClick={openEdit}
                        className="
                          flex
                          w-full
                          items-center
                          gap-2.5
                          rounded-xl
                          px-3
                          py-2.5
                          text-right
                          text-[12px]
                          font-semibold
                          text-slate-700
                          transition
                          hover:bg-slate-50
                        "
                      >
                        <Pencil
                          size={15}
                          className="text-blue-500"
                        />

                        <span>تعديل البيانات</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={openInfo}
                      disabled={loadingInfo}
                      className="
                        flex
                        w-full
                        items-center
                        gap-2.5
                        rounded-xl
                        px-3
                        py-2.5
                        text-right
                        text-[12px]
                        font-semibold
                        text-slate-700
                        transition
                        hover:bg-slate-50
                        disabled:cursor-not-allowed
                        disabled:opacity-60
                      "
                    >
                      {loadingInfo ? (
                        <Loader2
                          size={15}
                          className="animate-spin text-blue-500"
                        />
                      ) : (
                        <Eye
                          size={15}
                          className="text-slate-500"
                        />
                      )}

                      <span>
                        {loadingInfo
                          ? "جاري تحميل المعلومات..."
                          : "عرض المعلومات"}
                      </span>
                    </button>

                    {canUpdateCustomer && (
                      <button
                        type="button"
                        onClick={openTripRoom}
                        className="
                          flex
                          w-full
                          items-center
                          gap-2.5
                          rounded-xl
                          px-3
                          py-2.5
                          text-right
                          text-[12px]
                          font-semibold
                          text-slate-700
                          transition
                          hover:bg-slate-50
                        "
                      >
                        <BedDouble
                          size={15}
                          className="text-violet-500"
                        />

                        <span>
                          تغيير الرحلة / الغرفة
                        </span>
                      </button>
                    )}

                    {(canUpdateCustomer ||
                      canDeleteCustomer) && (
                        <div className="my-1 border-t border-slate-100" />
                      )}

                    {canDeleteCustomer && (
                      <button
                        type="button"
                        onClick={deleteCustomer}
                        disabled={deleting}
                        className="
                          flex
                          w-full
                          items-center
                          gap-2.5
                          rounded-xl
                          px-3
                          py-2.5
                          text-right
                          text-[12px]
                          font-semibold
                          text-red-600
                          transition
                          hover:bg-red-50
                          disabled:cursor-not-allowed
                          disabled:opacity-50
                        "
                      >
                        {deleting ? (
                          <Loader2
                            size={15}
                            className="animate-spin"
                          />
                        ) : (
                          <Trash2 size={15} />
                        )}

                        <span>
                          {deleting
                            ? "جاري الحذف..."
                            : "حذف المعتمر"}
                        </span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* =====================================================
              CONFIRMATION STATUS
          ===================================================== */}

          <div className="mt-2.5">
            <span
              className={`
                inline-flex
                items-center
                gap-1.5
                rounded-full
                px-2.5
                py-1
                text-[11px]
                font-extrabold
                ${isConfirmed
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
                }
              `}
            >
              {isConfirmed ? (
                <Check size={11} strokeWidth={3} />
              ) : (
                <CircleAlert
                  size={11}
                  strokeWidth={2.5}
                />
              )}

              {isConfirmed
                ? "مؤكد"
                : "بانتظار التأكيد"}
            </span>
          </div>
        </div>

        {/* =====================================================
            EXPANDED CONTENT
        ===================================================== */}

        {isExpanded && (
          <>
            {/* =====================================================
                REQUIREMENTS
            ===================================================== */}

            <div
              className="
                border-t
                border-slate-200
                px-3.5
                py-3
              "
            >
              <div className="mb-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="
                      flex
                      h-7
                      w-7
                      items-center
                      justify-center
                      rounded-lg
                      bg-white
                      text-blue-600
                      shadow-sm
                      ring-1
                      ring-slate-200
                    "
                  >
                    <Eye size={14} />
                  </div>

                  <div>
                    <p
                      className="
                        text-[11px]
                        font-extrabold
                        text-slate-700
                      "
                    >
                      متطلبات المعتمر
                    </p>

                    <p
                      className="
                        text-[9px]
                        font-medium
                        text-slate-400
                      "
                    >
                      الجواز والسكن والتأشيرة والتذكرة
                    </p>
                  </div>
                </div>
              </div>

              {/* =================================================
                  ROW 1
                  PASSPORT + HOUSING
              ================================================= */}

              <div className="grid grid-cols-2 gap-2">
                <DocumentStatus
                  type="passport"
                  label="الجواز"
                  required={true}
                  image={passport?.image}
                  number={passport?.number}
                  expiryInfo={passportExpiryInfo}
                  isSaving={savingType === "passport"}
                  onAdd={
                    canUpdateCustomer
                      ? () => addDocument("passport")
                      : undefined
                  }
                  onPreview={openPreview}
                  canUpdate={canUpdateCustomer}
                />

                <DocumentStatus
                  type="housing"
                  label="السكن"
                  required={needsHousing}
                  completed={hasHousing}
                  needsHousing={needsHousing}
                  canUpdate={false}
                />

                {/* =================================================
                    ROW 2
                    VISA + TICKET
                ================================================= */}

                <DocumentStatus
                  type="visa"
                  label="التأشيرة"
                  required={customer?.visaRequired}
                  image={visa?.image}
                  isSaving={savingType === "visa"}
                  onAdd={
                    canUpdateCustomer
                      ? () => addDocument("visa")
                      : undefined
                  }
                  onPreview={openPreview}
                  canUpdate={canUpdateCustomer}
                />

                <DocumentStatus
                  type="ticket"
                  label="التذكرة"
                  required={customer?.ticketRequired}
                  image={ticket?.image}
                  isSaving={savingType === "ticket"}
                  onAdd={
                    canUpdateCustomer
                      ? () => addDocument("ticket")
                      : undefined
                  }
                  onPreview={openPreview}
                  canUpdate={canUpdateCustomer}
                />
              </div>
            </div>

            {/* =====================================================
                NOTES
            ===================================================== */}

            <div
              className="
                border-t
                border-slate-200
                bg-slate-100/70
                px-3.5
                py-3
              "
            >
              <div className="mb-2.5 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <div
                    className="
                      flex
                      h-7
                      w-7
                      shrink-0
                      items-center
                      justify-center
                      rounded-lg
                      bg-slate-700
                      text-white
                      shadow-sm
                    "
                  >
                    <StickyNote size={14} />
                  </div>

                  <div className="min-w-0">
                    <p
                      className="
                        text-[11px]
                        font-extrabold
                        text-slate-700
                      "
                    >
                      ملاحظات
                    </p>

                    <p
                      className="
                        text-[9px]
                        font-medium
                        text-slate-400
                      "
                    >
                      {customerNotes.length > 0
                        ? `${customerNotes.length} ملاحظة`
                        : "لا توجد ملاحظات"}
                    </p>
                  </div>
                </div>

                {canUpdateCustomer && (
                  <button
                    type="button"
                    onClick={openAddNote}
                    disabled={addingNote}
                    className="
                      inline-flex
                      shrink-0
                      items-center
                      gap-1.5
                      rounded-lg
                      bg-slate-800
                      px-2.5
                      py-1.5
                      text-[10px]
                      font-extrabold
                      text-white
                      shadow-sm
                      transition
                      hover:bg-slate-700
                      active:scale-95
                      disabled:cursor-not-allowed
                      disabled:opacity-50
                    "
                  >
                    <Plus size={12} />
                    <span>إضافة ملاحظة</span>
                  </button>
                )}
              </div>

              {customerNotes.length > 0 ? (
                <div className="space-y-2">
                  {customerNotes.map((note, index) => (
                    <div
                      key={`${customer?._id}-note-${index}`}
                      className={`
                        group
                        flex
                        items-start
                        gap-2
                        rounded-xl
                        bg-gradient-to-l
                        px-3
                        py-2.5
                        shadow-sm
                        ${hotelColors?.progress ||
                        "from-slate-700 to-slate-800"
                        }
                      `}
                    >
                      <p
                        className="
                          min-w-0
                          flex-1
                          break-words
                          text-[12px]
                          font-bold
                          leading-5
                          text-white
                        "
                      >
                        {note}
                      </p>

                      {canUpdateCustomer && (
                        <button
                          type="button"
                          onClick={() =>
                            deleteNote(index)
                          }
                          disabled={
                            deletingNoteIndex === index
                          }
                          title="حذف الملاحظة"
                          className="
                            flex
                            h-7
                            w-7
                            shrink-0
                            items-center
                            justify-center
                            rounded-lg
                            bg-white/10
                            text-white/80
                            transition
                            hover:bg-red-500
                            hover:text-white
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                          "
                        >
                          {deletingNoteIndex === index ? (
                            <Loader2
                              size={13}
                              className="animate-spin"
                            />
                          ) : (
                            <Trash2 size={13} />
                          )}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                canUpdateCustomer && (
                  <button
                    type="button"
                    onClick={openAddNote}
                    className="
                      flex
                      w-full
                      items-center
                      justify-center
                      gap-1.5
                      rounded-xl
                      border
                      border-dashed
                      border-slate-300
                      bg-white/60
                      px-3
                      py-4
                      text-[11px]
                      font-bold
                      text-slate-400
                      transition
                      hover:border-slate-400
                      hover:bg-white
                      hover:text-slate-600
                    "
                  >
                    <StickyNote size={14} />
                    <span>
                      اضغط لإضافة أول ملاحظة
                    </span>
                  </button>
                )
              )}
            </div>
          </>
        )}

        {/* =====================================================
            DOCUMENT SAVING OVERLAY
        ===================================================== */}

        {isDocumentSaving && (
          <div
            className="
              pointer-events-none
              absolute
              inset-0
              z-10
              rounded-[20px]
              bg-white/45
              backdrop-blur-[1px]
            "
          >
            <div
              className="
                absolute
                left-1/2
                top-1/2
                flex
                -translate-x-1/2
                -translate-y-1/2
                items-center
                gap-2
                rounded-xl
                border
                border-slate-200
                bg-white
                px-3
                py-2
                text-xs
                font-bold
                text-slate-600
                shadow-lg
              "
            >
              <Loader2
                size={14}
                className="animate-spin text-blue-600"
              />
              جاري الحفظ...
            </div>
          </div>
        )}
      </div>

      {/* =====================================================
          ADD NOTE MODAL
      ===================================================== */}

      {showAddNoteModal &&
        createPortal(
          <div
            dir="rtl"
            className="
              fixed
              inset-0
              z-[9999]
              flex
              items-center
              justify-center
              bg-slate-950/40
              p-4
              backdrop-blur-sm
            "
            onMouseDown={(event) => {
              if (
                event.target === event.currentTarget
              ) {
                closeAddNote();
              }
            }}
          >
            <div
              className="
                flex
                max-h-[95vh]
                w-full
                max-w-2xl
                flex-col
                overflow-hidden
                rounded-3xl
                bg-white
                shadow-2xl
              "
            >
              <div
                className="
                  shrink-0
                  border-b
                  border-slate-100
                  bg-white
                  px-6
                  py-5
                "
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="
                        flex
                        h-11
                        w-11
                        shrink-0
                        items-center
                        justify-center
                        rounded-2xl
                        bg-blue-50
                        text-blue-600
                        ring-1
                        ring-blue-100
                      "
                    >
                      <StickyNote size={19} />
                    </div>

                    <div className="min-w-0">
                      <h2
                        className="
                          text-base
                          font-extrabold
                          text-slate-900
                        "
                      >
                        إضافة ملاحظة
                      </h2>

                      <p
                        className="
                          mt-0.5
                          text-[11px]
                          font-medium
                          text-slate-400
                        "
                      >
                        أضف ملاحظة جديدة لهذا المعتمر
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={closeAddNote}
                    disabled={addingNote}
                    className="
                      flex
                      h-9
                      w-9
                      shrink-0
                      items-center
                      justify-center
                      rounded-xl
                      border
                      border-slate-200
                      bg-slate-50
                      text-slate-500
                      transition-all
                      hover:border-red-100
                      hover:bg-red-50
                      hover:text-red-500
                      disabled:cursor-not-allowed
                      disabled:opacity-50
                    "
                    title="إغلاق"
                  >
                    <X size={17} />
                  </button>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="p-6">
                  <label
                    className="
                      mb-2.5
                      block
                      text-[11px]
                      font-extrabold
                      text-slate-700
                    "
                  >
                    الملاحظة
                  </label>

                  <textarea
                    value={noteText}
                    onChange={(event) => {
                      setNoteText(event.target.value);
                    }}
                    onKeyDown={(event) => {
                      if (
                        event.key === "Enter" &&
                        event.ctrlKey
                      ) {
                        event.preventDefault();

                        if (
                          !addingNote &&
                          noteText.trim()
                        ) {
                          addNote();
                        }
                      }
                    }}
                    placeholder="اكتب الملاحظة هنا..."
                    rows={8}
                    autoFocus
                    disabled={addingNote}
                    maxLength={500}
                    className="
                      w-full
                      resize-none
                      rounded-2xl
                      border
                      border-slate-200
                      bg-slate-50
                      px-4
                      py-3.5
                      text-right
                      text-sm
                      font-medium
                      leading-7
                      text-slate-700
                      outline-none
                      transition-all
                      placeholder:text-slate-400
                      focus:border-blue-300
                      focus:bg-white
                      focus:ring-4
                      focus:ring-blue-50
                      disabled:cursor-not-allowed
                      disabled:opacity-60
                    "
                  />

                  <div className="mt-2.5 flex items-center justify-between">
                    <p
                      className="
                        text-[9px]
                        font-medium
                        text-slate-400
                      "
                    >
                      يمكنك الضغط على Ctrl + Enter للحفظ
                    </p>

                    <p
                      className={`
                        text-[9px]
                        font-bold
                        ${noteText.length >= 500
                          ? "text-red-500"
                          : "text-slate-400"
                        }
                      `}
                    >
                      {noteText.length}/500
                    </p>
                  </div>
                </div>
              </div>

              <div
                className="
                  shrink-0
                  border-t
                  border-slate-100
                  bg-white
                  px-6
                  py-4
                "
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={addNote}
                    disabled={
                      addingNote ||
                      !noteText.trim() ||
                      noteText.length > 500
                    }
                    className="
                      inline-flex
                      h-11
                      flex-1
                      items-center
                      justify-center
                      gap-2
                      rounded-xl
                      bg-blue-600
                      px-5
                      text-xs
                      font-extrabold
                      text-white
                      shadow-sm
                      shadow-blue-100
                      transition-all
                      hover:bg-blue-700
                      hover:shadow-md
                      disabled:cursor-not-allowed
                      disabled:opacity-50
                    "
                  >
                    {addingNote ? (
                      <>
                        <Loader2
                          size={15}
                          className="animate-spin"
                        />
                        جاري الحفظ...
                      </>
                    ) : (
                      <>
                        <Check size={15} />
                        حفظ الملاحظة
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={closeAddNote}
                    disabled={addingNote}
                    className="
                      h-11
                      rounded-xl
                      border
                      border-slate-200
                      bg-white
                      px-5
                      text-xs
                      font-extrabold
                      text-slate-600
                      transition-all
                      hover:bg-slate-50
                      hover:text-slate-800
                      disabled:cursor-not-allowed
                      disabled:opacity-50
                    "
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* =====================================================
          EDIT CUSTOMER
      ===================================================== */}

      {showEditModal && canUpdateCustomer && (
        <CustomerModal
          tripId={tripId}
          room={room}
          customer={customer}
          close={() => setShowEditModal(false)}
        />
      )}

      {/* =====================================================
          CUSTOMER INFO
      ===================================================== */}

      {infoCustomer && (
        <CustomerInfoModal
          customer={infoCustomer}
          close={closeInfo}
        />
      )}

      {/* =====================================================
          TRIP / ROOM
      ===================================================== */}

      {showTripRoomModal && canUpdateCustomer && (
        <CustomerTripRoomModal
          customer={customer}
          close={() => setShowTripRoomModal(false)}
        />
      )}

      {/* =====================================================
          PASSPORT
      ===================================================== */}

      {showPassportForm && canUpdateCustomer && (
        <PassportModal
          number={passportNumberInput}
          expiryDate={passportExpiryDateInput}
          file={passportFile}
          existingImage={passport?.image}
          error={passportFormError}
          saving={savingType === "passport"}
          setNumber={setPassportNumberInput}
          setExpiryDate={setPassportExpiryDateInput}
          setFile={setPassportFile}
          setError={setPassportFormError}
          onClose={closePassportForm}
          onSubmit={submitPassportForm}
          inputRef={passportInputRef}
          isEditing={Boolean(passport)}
        />
      )}

      {/* =====================================================
          DOCUMENT PREVIEW
      ===================================================== */}

      <DocumentPreview
        preview={preview}
        onClose={closePreview}
      />
    </>
  );
}