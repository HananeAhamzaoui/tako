
import { createPortal } from "react-dom";

import Header from "./customerModal/Header";
import Footer from "./customerModal/Footer";
import Info from "./customerModal/Info";
import Program from "./customerModal/Program";
import Confirmation from "./customerModal/Confirmation";
import Requirements from "./customerModal/Requirements";
import Note from "./customerModal/Note";
import Account from "./customerModal/Account";
import Passport from "./customerModal/Passport";

import useCustomerModal from "./hooks/useCustomerModal";

// =====================================================
// BRAND COLORS
// =====================================================

const BLUE = "#2e72a8";
const ORANGE = "#d17146";

// =====================================================
// COMPONENT
// =====================================================

export default function CustomerModal({
  tripId,
  room,
  customer,
  close,
}) {
  const modal = useCustomerModal({
    tripId,
    room,
    customer,
    close,
  });

  const {
    // GENERAL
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
  } = modal;

  return createPortal(
    <div
      dir="rtl"
      className="
        fixed inset-0 z-[9999]
        flex items-center justify-center
        bg-slate-950/55
        p-3 sm:p-4
        backdrop-blur-[2px]
      "
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) {
          close();
        }
      }}
    >
      <div
        className="
          flex w-full max-w-4xl flex-col
          max-h-[95vh] min-h-0
          overflow-hidden
          rounded-3xl
          border border-slate-200
          bg-white
          shadow-2xl
          ring-1 ring-black/[0.03]
        "
      >
        {/* =====================================================
            HEADER
        ===================================================== */}

        <div
          className="
            relative shrink-0
            overflow-hidden
            bg-gradient-to-br
            from-[#2e72a8]
            to-[#245f8d]
          "
        >
          {/* Decorative background shapes */}

          <div
            className="
              pointer-events-none
              absolute -left-12 -top-16
              h-40 w-40
              rounded-full
              bg-white/[0.08]
            "
          />

          <div
            className="
              pointer-events-none
              absolute -bottom-20 right-20
              h-36 w-36
              rounded-full
              bg-[#d17146]/20
            "
          />

          <div className="relative z-10">
            <Header
              isEdit={isEdit}
              room={room}
              close={close}
              saving={saving}
              capacity={capacity}
              occupied={occupied}
              isFull={isFull}
            />
          </div>
        </div>

        {/* =====================================================
            BODY
        ===================================================== */}

        <div
          className="
            min-h-0 flex-1
            overflow-y-auto
            overscroll-contain
            bg-slate-50/70
          "
        >
          <div className="p-4 sm:p-6">
            {/* PAGE INDICATOR */}

            <div className="mb-6">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-400">
                    {isEdit
                      ? "تحديث بيانات العميل"
                      : "تسجيل عميل جديد"}
                  </p>

                  <h3 className="mt-1 text-base font-bold text-slate-800">
                    {currentPage === 1 &&
                      "المعلومات الشخصية والوثائق"}

                    {currentPage === 2 &&
                      "معلومات الحساب والمصدر"}

                    {currentPage === 3 &&
                      "البرنامج والتأكيدات"}
                  </h3>
                </div>

                <span
                  className="
                    inline-flex shrink-0 items-center
                    rounded-full
                    border border-[#2e72a8]/10
                    bg-[#2e72a8]/[0.07]
                    px-3 py-1.5
                    text-xs font-bold
                    text-[#2e72a8]
                  "
                >
                  {currentPage} / {totalPages}
                </span>
              </div>

              {/* Progress bar */}

              <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="
                    h-full rounded-full
                    bg-gradient-to-r
                    from-[#2e72a8]
                    to-[#d17146]
                    transition-all duration-300
                  "
                  style={{
                    width: `${totalPages > 0
                      ? (currentPage / totalPages) * 100
                      : 0
                      }%`,
                  }}
                />
              </div>
            </div>

            {/* =================================================
                PAGE 1 / 3
            ================================================= */}

            {currentPage === 1 && (
              <div className="space-y-5">
                {/* PERSONAL INFORMATION */}

                <section
                  className="
                    rounded-2xl
                    border border-slate-200
                    bg-white
                    p-4 sm:p-5
                    shadow-sm shadow-slate-200/30
                  "
                >
                  <Info
                    form={form}
                    updateForm={updateForm}
                    saving={saving}
                    inputClass={inputClass}
                    labelClass={labelClass}
                  />
                </section>

                {/* PASSPORT — CREATE ONLY */}

                {!isEdit && (
                  <section
                    className="
                      rounded-2xl
                      border border-slate-200
                      bg-white
                      p-4 sm:p-5
                      shadow-sm shadow-slate-200/30
                    "
                  >
                    <Passport
                      form={form}
                      updateForm={updateForm}
                      saving={saving}
                      passportPreview={passportPreview}
                      handlePassportFile={handlePassportFile}
                      removePassportFile={removePassportFile}
                      inputClass={inputClass}
                      labelClass={labelClass}
                    />
                  </section>
                )}

                {/* REQUIREMENTS */}

                <section
                  className="
                    rounded-2xl
                    border border-slate-200
                    bg-white
                    p-4 sm:p-5
                    shadow-sm shadow-slate-200/30
                  "
                >
                  <Requirements
                    form={form}
                    updateForm={updateForm}
                    saving={saving}
                    inputClass={inputClass}
                  />
                </section>
              </div>
            )}

            {/* =================================================
                PAGE 2 / 3
            ================================================= */}

            {currentPage === 2 && (
              <section
                className="
                  rounded-2xl
                  border border-slate-200
                  bg-white
                  p-4 sm:p-5
                  shadow-sm shadow-slate-200/30
                "
              >
                <Account
                  accountMode={accountMode}
                  setAccountMode={setAccountMode}
                  form={form}
                  updateForm={updateForm}
                  newAccount={newAccount}
                  updateNewAccount={updateNewAccount}
                  accounts={accounts}
                  accountsLoading={accountsLoading}
                  saving={saving}
                  selectedAccount={selectedAccount}
                  getAccountTypeLabel={getAccountTypeLabel}
                  getResponsibleName={getResponsibleName}
                  sourceMode={sourceMode}
                  setSourceMode={setSourceMode}
                  newSource={newSource}
                  updateNewSource={updateNewSource}
                  currentSourceId={currentSourceId}
                  updateSource={updateSource}
                  selectedSource={selectedSource}
                  sources={sources}
                  sourcesLoading={sourcesLoading}
                  inputClass={inputClass}
                  labelClass={labelClass}
                />
              </section>
            )}

            {/* =================================================
                PAGE 3 / 3
            ================================================= */}

            {currentPage === 3 && (
              <div className="space-y-5">
                {/* PROGRAM */}

                <section
                  className="
                    rounded-2xl
                    border border-slate-200
                    bg-white
                    p-4 sm:p-5
                    shadow-sm shadow-slate-200/30
                  "
                >
                  <Program
                    form={form}
                    updateForm={updateForm}
                    programs={programs}
                    programsLoading={programsLoading}
                    saving={saving}
                    handleProgramChange={handleProgramChange}
                    inputClass={inputClass}
                    labelClass={labelClass}
                  />
                </section>

                {/* CONFIRMATION */}

                <section
                  className="
                    rounded-2xl
                    border border-slate-200
                    bg-white
                    p-4 sm:p-5
                    shadow-sm shadow-slate-200/30
                  "
                >
                  <Confirmation
                    form={form}
                    updateForm={updateForm}
                  />
                </section>

                {/* NOTE */}

                <section
                  className="
                    rounded-2xl
                    border border-[#d17146]/20
                    bg-white
                    p-4 sm:p-5
                    shadow-sm shadow-slate-200/30
                  "
                >
                  <Note
                    form={form}
                    updateForm={updateForm}
                    saving={saving}
                    inputClass={inputClass}
                  />
                </section>
              </div>
            )}
          </div>
        </div>

        {/* =====================================================
            FOOTER
        ===================================================== */}

        <div
          className="
            relative z-10
            shrink-0
            border-t border-slate-200
            bg-white
            shadow-[0_-4px_16px_rgba(15,23,42,0.03)]
          "
        >
          <Footer
            currentPage={currentPage}
            totalPages={totalPages}
            previousPage={previousPage}
            nextPage={nextPage}
            save={save}
            saving={saving}
            programsLoading={programsLoading}
            accountsLoading={accountsLoading}
            sourcesLoading={sourcesLoading}
            isEdit={isEdit}
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}
