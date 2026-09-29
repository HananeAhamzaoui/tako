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

export default function CustomerModal({ tripId, room, customer, close }) {
  const modal = useCustomerModal({
    tripId,
    room,
    customer,
    close,
  });

  const {
    // =====================================================
    // GENERAL
    // =====================================================

    isEdit,
    saving,

    // =====================================================
    // ACCOUNT
    // =====================================================

    accountMode,
    setAccountMode,

    newAccount,
    updateNewAccount,

    accounts,
    accountsLoading,

    selectedAccount,

    getAccountTypeLabel,
    getResponsibleName,

    // =====================================================
    // SOURCE
    // =====================================================

    sourceMode,
    setSourceMode,

    newSource,
    updateNewSource,

    sources,
    sourcesLoading,

    selectedSource,

    currentSourceId,
    updateSource,

    // =====================================================
    // FORM
    // =====================================================

    form,
    updateForm,

    // =====================================================
    // PROGRAM
    // =====================================================

    programs,
    programsLoading,

    handleProgramChange,

    // =====================================================
    // PASSPORT
    // =====================================================

    passportPreview,
    handlePassportFile,
    removePassportFile,

    // =====================================================
    // SAVE
    // =====================================================

    save,

    // =====================================================
    // ROOM
    // =====================================================

    capacity,
    occupied,
    isFull,

    // =====================================================
    // STYLES
    // =====================================================

    inputClass,
    labelClass,

    // =====================================================
    // PAGINATION
    // =====================================================

    currentPage,
    totalPages,
    previousPage,
    nextPage,
  } = modal;

  return createPortal(
    <div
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
    >
      <div
        className="
          flex
          max-h-[95vh]
          w-full
          max-w-4xl
          flex-col
          overflow-hidden
          rounded-3xl
          bg-white
          shadow-2xl
        "
      >
        {/* ===================================================
            HEADER
        =================================================== */}

        <Header
          isEdit={isEdit}
          room={room}
          close={close}
          saving={saving}
          capacity={capacity}
          occupied={occupied}
          isFull={isFull}
        />

        {/* ===================================================
            BODY
        =================================================== */}

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="p-6">
            {/* =================================================
                PAGE 1 / 3

                Personal Information
                Passport — Create only
                Requirements
            ================================================= */}

            {currentPage === 1 && (
              <div className="space-y-8">
                {/* PERSONAL INFORMATION */}

                <Info
                  form={form}
                  updateForm={updateForm}
                  saving={saving}
                  inputClass={inputClass}
                  labelClass={labelClass}
                />

                {/* PASSPORT — CREATE ONLY */}

                {!isEdit && (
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
                )}

                {/* REQUIREMENTS */}

                <Requirements
                  form={form}
                  updateForm={updateForm}
                  saving={saving}
                  inputClass={inputClass}
                />
              </div>
            )}

            {/* =================================================
                PAGE 2 / 3

                Account
                Source
            ================================================= */}

            {currentPage === 2 && (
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
            )}

            {/* =================================================
                PAGE 3 / 3

                Program
                Confirmation
                Note
            ================================================= */}

            {currentPage === 3 && (
              <div className="space-y-8">
                {/* PROGRAM */}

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

                {/* CONFIRMATION */}

                <Confirmation form={form} updateForm={updateForm} />

                {/* NOTE */}

                <Note
                  form={form}
                  updateForm={updateForm}
                  saving={saving}
                  inputClass={inputClass}
                />
              </div>
            )}
          </div>
        </div>

        {/* ===================================================
            FOOTER
        =================================================== */}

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
    </div>,
    document.body,
  );
}
