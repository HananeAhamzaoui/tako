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
} from "lucide-react";

import Swal from "sweetalert2";

import api from "../../api";

import DocumentStatus from "./DocumentStatus";
import PassportModal from "./PassportModal";
import DocumentPreview from "./DocumentPreview";
import CustomerModal from "./CustomerModal";
import CustomerInfoModal from "./CustomerInfoModal";
import CustomerTripRoomModal from "./CustomerTripRoomModal";

import useCustomerDocuments from "./hooks/useCustomerDocuments";

import { getStatusClass } from "./utils/documentUtils";

export default function CustomerCard({ customer }) {
  const queryClient = useQueryClient();

  // =====================================================
  // MODALS
  // =====================================================

  const [showActions, setShowActions] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showTripRoomModal, setShowTripRoomModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // =====================================================
  // CUSTOMER DOCUMENTS
  // =====================================================

  const {
    passport,
    visa,
    ticket,

    passportStatus,
    visaStatus,
    ticketStatus,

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
  // CUSTOMER NAME
  // =====================================================

  const fullArabicName =
    `${customer?.arFirstName || ""} ${customer?.arLastName || ""}`.trim();

  const fullFrenchName =
    `${customer?.frFirstName || ""} ${customer?.frLastName || ""}`.trim();

  // =====================================================
  // CUSTOMER SOURCE
  // =====================================================

  const account =
    customer?.accountId && typeof customer.accountId === "object"
      ? customer.accountId
      : null;

  const source =
    account?.sourceId && typeof account.sourceId === "object"
      ? account.sourceId
      : null;

  const sourceName = String(source?.name || "").trim();
  const sourceType = String(source?.type || "").trim();

  // =====================================================
  // STATUS
  // =====================================================

  const isConfirmed = Boolean(customer?.confirmed);

  const isDocumentSaving = savingType !== null;

  // =====================================================
  // CUSTOMER LOCATION
  // =====================================================

  const tripId = customer?.tripId?._id || customer?.tripId || "";

  const room =
    customer?.roomId && typeof customer.roomId === "object"
      ? customer.roomId
      : null;

  // =====================================================
  // EDIT
  // =====================================================

  const openEdit = () => {
    setShowActions(false);
    setShowEditModal(true);
  };

  // =====================================================
  // INFO
  // =====================================================

  const openInfo = () => {
    setShowActions(false);
    setShowInfoModal(true);
  };

  // =====================================================
  // CHANGE TRIP / ROOM
  // =====================================================

  const openTripRoom = () => {
    setShowActions(false);
    setShowTripRoomModal(true);
  };

  // =====================================================
  // DELETE
  // =====================================================

  const deleteCustomer = async () => {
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

      await api.delete(`/customers/${customer._id}`);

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

      const data = error.response?.data;

      await Swal.fire({
        icon: "error",
        title: "تعذر حذف المعتمر",
        text:
          data?.message ||
          data?.error ||
          error.message ||
          "حدث خطأ أثناء حذف المعتمر.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#ef4444",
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
  // RETURN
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
        onChange={(event) => handleFileSelected("passport", event)}
      />

      <input
        ref={visaInputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(event) => handleFileSelected("visa", event)}
      />

      <input
        ref={ticketInputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(event) => handleFileSelected("ticket", event)}
      />

      {/* =====================================================
          CUSTOMER CARD
      ===================================================== */}

      <div
        dir="rtl"
        className="
          group
          relative
          overflow-visible
          rounded-2xl
          border
          border-slate-200
          bg-gradient-to-br
          from-white
          via-white
          to-slate-50
          shadow-[0_3px_12px_rgba(15,23,42,0.04)]
          transition-all
          duration-200
          hover:-translate-y-[1px]
          hover:border-blue-200
          hover:shadow-[0_8px_22px_rgba(15,23,42,0.07)]
        "
      >
        {/* ===================================================
            TOP ACCENT
        =================================================== */}

        <div
          className={`
            absolute
            right-0
            top-0
            h-full
            w-1
            rounded-r-2xl
            ${
              isConfirmed
                ? "bg-gradient-to-b from-emerald-400 to-emerald-600"
                : "bg-gradient-to-b from-amber-300 to-orange-400"
            }
          `}
        />

        {/* ===================================================
            CUSTOMER HEADER
        =================================================== */}

        <div
          className="
            border-b
            border-slate-100
            bg-white/70
            px-3
            py-2.5
          "
        >
          <div className="flex items-center gap-2">
            {/* AVATAR */}

            <div
              className={`
                relative
                flex
                h-9
                w-9
                shrink-0
                items-center
                justify-center
                rounded-xl
                shadow-sm
                ${
                  isConfirmed
                    ? "bg-gradient-to-br from-blue-50 to-indigo-100 text-blue-600"
                    : "bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500"
                }
              `}
            >
              <UserRound size={15} strokeWidth={1.8} />

              <span
                className={`
                  absolute
                  -bottom-0.5
                  -left-0.5
                  h-2.5
                  w-2.5
                  rounded-full
                  border-2
                  border-white
                  ${isConfirmed ? "bg-emerald-500" : "bg-amber-400"}
                `}
              />
            </div>

            {/* CUSTOMER INFO */}

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  {/* ARABIC NAME */}

                  <h4
                    className="
                      truncate
                      text-[11px]
                      font-extrabold
                      leading-4
                      text-slate-900
                    "
                  >
                    {fullArabicName || "معتمر بدون اسم"}
                  </h4>

                  {/* FRENCH NAME */}

                  {fullFrenchName && (
                    <p
                      className="
                        truncate
                        text-[8px]
                        font-medium
                        leading-3
                        text-slate-400
                      "
                    >
                      {fullFrenchName}
                    </p>
                  )}

                  {/* SOURCE */}

                  {sourceName && (
                    <div className="mt-1 flex min-w-0 items-center gap-1">
                      <span className="shrink-0 text-[7px] text-slate-400">
                        المصدر:
                      </span>

                      <span
                        className="
                          truncate
                          text-[8px]
                          font-extrabold
                          text-blue-600
                        "
                      >
                        {sourceName}
                      </span>

                      <span
                        className="
                          shrink-0
                          rounded-full
                          bg-blue-50
                          px-1.5
                          py-0.5
                          text-[6px]
                          font-extrabold
                          text-blue-500
                        "
                      >
                        {sourceType === "agency" ? "وكالة" : "شخص"}
                      </span>
                    </div>
                  )}
                </div>

                {/* ACTIONS */}

                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowActions((prev) => !prev)}
                    disabled={isDocumentSaving || savingConfirmed || deleting}
                    title="إجراءات"
                    className="
                      flex
                      h-7
                      w-7
                      items-center
                      justify-center
                      rounded-lg
                      border
                      border-slate-200
                      bg-slate-50
                      text-slate-500
                      transition
                      hover:border-blue-200
                      hover:bg-blue-50
                      hover:text-blue-600
                      disabled:cursor-not-allowed
                      disabled:opacity-50
                    "
                  >
                    {deleting ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <MoreVertical size={14} />
                    )}
                  </button>

                  {/* ACTIONS DROPDOWN */}

                  {showActions && (
                    <>
                      <button
                        type="button"
                        aria-label="close actions"
                        onClick={() => setShowActions(false)}
                        className="
                          fixed
                          inset-0
                          z-40
                          cursor-default
                        "
                      />

                      <div
                        className="
                          absolute
                          left-0
                          top-9
                          z-50
                          w-48
                          overflow-hidden
                          rounded-2xl
                          border
                          border-slate-200
                          bg-white
                          p-1.5
                          shadow-[0_15px_45px_rgba(15,23,42,0.18)]
                        "
                      >
                        {/* EDIT */}

                        <button
                          type="button"
                          onClick={openEdit}
                          className="
                            flex
                            w-full
                            items-center
                            gap-3
                            rounded-xl
                            px-3
                            py-2.5
                            text-right
                            text-xs
                            font-bold
                            text-slate-700
                            transition
                            hover:bg-blue-50
                            hover:text-blue-700
                          "
                        >
                          <span
                            className="
                              flex
                              h-7
                              w-7
                              items-center
                              justify-center
                              rounded-lg
                              bg-blue-50
                              text-blue-600
                            "
                          >
                            <Pencil size={13} />
                          </span>

                          <span>تعديل البيانات</span>
                        </button>

                        {/* INFO */}

                        <button
                          type="button"
                          onClick={openInfo}
                          className="
                            flex
                            w-full
                            items-center
                            gap-3
                            rounded-xl
                            px-3
                            py-2.5
                            text-right
                            text-xs
                            font-bold
                            text-slate-700
                            transition
                            hover:bg-slate-50
                            hover:text-slate-900
                          "
                        >
                          <span
                            className="
                              flex
                              h-7
                              w-7
                              items-center
                              justify-center
                              rounded-lg
                              bg-slate-100
                              text-slate-600
                            "
                          >
                            <Eye size={13} />
                          </span>

                          <span>عرض المعلومات</span>
                        </button>

                        {/* CHANGE TRIP / ROOM */}

                        <button
                          type="button"
                          onClick={openTripRoom}
                          className="
                            flex
                            w-full
                            items-center
                            gap-3
                            rounded-xl
                            px-3
                            py-2.5
                            text-right
                            text-xs
                            font-bold
                            text-slate-700
                            transition
                            hover:bg-orange-50
                            hover:text-orange-700
                          "
                        >
                          <span
                            className="
                              flex
                              h-7
                              w-7
                              items-center
                              justify-center
                              rounded-lg
                              bg-orange-50
                              text-orange-600
                            "
                          >
                            <BedDouble size={13} />
                          </span>

                          <span>تغيير الرحلة / الغرفة</span>
                        </button>

                        <div className="my-1 border-t border-slate-100" />

                        {/* DELETE */}

                        <button
                          type="button"
                          onClick={deleteCustomer}
                          disabled={deleting}
                          className="
                            flex
                            w-full
                            items-center
                            gap-3
                            rounded-xl
                            px-3
                            py-2.5
                            text-right
                            text-xs
                            font-bold
                            text-red-600
                            transition
                            hover:bg-red-50
                            disabled:opacity-50
                          "
                        >
                          <span
                            className="
                              flex
                              h-7
                              w-7
                              items-center
                              justify-center
                              rounded-lg
                              bg-red-50
                              text-red-500
                            "
                          >
                            <Trash2 size={13} />
                          </span>

                          <span>حذف المعتمر</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* CONFIRMED TOGGLE */}

                <button
                  type="button"
                  onClick={toggleConfirmed}
                  disabled={savingConfirmed}
                  title={isConfirmed ? "إلغاء تأكيد المعتمر" : "تأكيد المعتمر"}
                  className={`
                    relative
                    flex
                    h-5
                    w-9
                    shrink-0
                    items-center
                    rounded-full
                    p-0.5
                    transition-all
                    duration-200
                    ${isConfirmed ? "bg-emerald-500" : "bg-slate-200"}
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
                      ${isConfirmed ? "-translate-x-4" : "translate-x-0"}
                    `}
                  >
                    {savingConfirmed ? (
                      <Loader2
                        size={8}
                        className="animate-spin text-slate-400"
                      />
                    ) : isConfirmed ? (
                      <Check
                        size={8}
                        strokeWidth={3}
                        className="text-emerald-500"
                      />
                    ) : null}
                  </span>
                </button>
              </div>

              {/* STATUS */}

              <div className="mt-1">
                <span
                  className={`
                    inline-flex
                    items-center
                    gap-1
                    rounded-full
                    px-1.5
                    py-0.5
                    text-[7px]
                    font-extrabold
                    ${
                      isConfirmed
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-amber-50 text-amber-600"
                    }
                  `}
                >
                  {isConfirmed ? (
                    <Check size={7} strokeWidth={3} />
                  ) : (
                    <CircleAlert size={7} strokeWidth={2.5} />
                  )}

                  {isConfirmed ? "مؤكد" : "بانتظار التأكيد"}
                </span>
              </div>
            </div>
          </div>

          {/* =================================================
              CUSTOMER NOTE
          ================================================= */}

          {customer?.note && (
            <div
              className="
                mt-2
                flex
                items-center
                gap-1.5
                rounded-xl
                border
                border-amber-100
                bg-gradient-to-l
                from-amber-50
                to-orange-50/50
                px-2.5
                py-1.5
              "
            >
              <StickyNote
                size={10}
                strokeWidth={1.8}
                className="shrink-0 text-amber-500"
              />

              <p
                className="
                  truncate
                  text-[8px]
                  font-medium
                  leading-3.5
                  text-amber-800
                "
              >
                {customer.note}
              </p>
            </div>
          )}
        </div>

        {/* =====================================================
            DOCUMENT SECTION
        ===================================================== */}

        <div
          className="
            border-t
            border-slate-200
            bg-gradient-to-br
            from-slate-50
            via-slate-50/80
            to-blue-50/30
            px-2.5
            py-2.5
          "
        >
          <div className="grid grid-cols-3 gap-1.5">
            <DocumentStatus
              type="passport"
              label="الجواز"
              status={passportStatus}
              image={passport?.image}
              number={passport?.number}
              isSaving={savingType === "passport"}
              onAdd={() => addDocument("passport")}
              onPreview={openPreview}
            />

            <DocumentStatus
              type="visa"
              label="التأشيرة"
              status={visaStatus}
              image={visa?.image}
              isSaving={savingType === "visa"}
              getStatusClass={getStatusClass}
              onAdd={() => addDocument("visa")}
              onPreview={openPreview}
            />

            <DocumentStatus
              type="ticket"
              label="التذكرة"
              status={ticketStatus}
              image={ticket?.image}
              isSaving={savingType === "ticket"}
              getStatusClass={getStatusClass}
              onAdd={() => addDocument("ticket")}
              onPreview={openPreview}
            />
          </div>
        </div>

        {/* =====================================================
            SAVING OVERLAY
        ===================================================== */}

        {isDocumentSaving && (
          <div
            className="
              pointer-events-none
              absolute
              inset-0
              z-10
              rounded-2xl
              bg-white/30
              backdrop-blur-[1px]
            "
          />
        )}
      </div>

      {/* =====================================================
          CUSTOMER EDIT MODAL
      ===================================================== */}

      {showEditModal && (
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

      {showInfoModal && (
        <CustomerInfoModal
          customer={customer}
          close={() => setShowInfoModal(false)}
        />
      )}

      {/* =====================================================
          CHANGE TRIP / ROOM
      ===================================================== */}

      {showTripRoomModal && (
        <CustomerTripRoomModal
          customer={customer}
          close={() => setShowTripRoomModal(false)}
        />
      )}

      {/* =====================================================
          PASSPORT MODAL
      ===================================================== */}

      {showPassportForm && (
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

      <DocumentPreview preview={preview} onClose={closePreview} />
    </>
  );
}
