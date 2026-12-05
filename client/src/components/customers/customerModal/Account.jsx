
import { User, UserPlus, UserCheck, UsersRound, X } from "lucide-react";
import SourceSelector from "./SourceSelector";

export default function Account({
  accountMode,
  setAccountMode,

  form,
  updateForm,

  newAccount,
  updateNewAccount,

  accounts,
  accountsLoading,
  saving,

  selectedAccount,
  getAccountTypeLabel,
  getResponsibleName,

  sourceMode,
  setSourceMode,
  newSource,
  updateNewSource,
  currentSourceId,
  updateSource,
  selectedSource,
  sources,
  sourcesLoading,
  creatingSource,
  createSource,

  inputClass,
  labelClass,
}) {
  const notes = Array.isArray(newAccount.note)
    ? newAccount.note
    : newAccount.note
      ? [newAccount.note]
      : [];

  const addNote = () => {
    updateNewAccount("note", [...notes, ""]);
  };

  const updateNote = (index, value) => {
    const updatedNotes = [...notes];
    updatedNotes[index] = value;

    updateNewAccount("note", updatedNotes);
  };

  const removeNote = (index) => {
    const updatedNotes = notes.filter(
      (_, noteIndex) => noteIndex !== index
    );

    updateNewAccount("note", updatedNotes);
  };

  return (
    <div className="space-y-6">
      {/* =====================================================
          ACCOUNT MODE
      ===================================================== */}

      <div>
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <UsersRound size={19} strokeWidth={2.2} />
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-800">
              الحساب
            </h3>

            <p className="mt-0.5 text-[11px] text-slate-400">
              اختر حسابًا موجودًا أو أنشئ حسابًا جديدًا
            </p>
          </div>
        </div>

        {/* ACCOUNT EXPLANATION */}
        <div className="mb-5 rounded-xl border border-blue-100 bg-blue-50/60 px-3 py-2.5">
          <p className="text-xs leading-6 text-slate-600">
            يجمع الحساب عدة أشخاص يدفعون معًا ويرغبون في الحصول
            على وصل واحد يشمل الجميع.
            <span className="font-semibold text-blue-700">
              {" "}مثال: عائلة من 4 أشخاص = حساب واحد + وصل واحد.
            </span>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => setAccountMode("existing")}
            className={`rounded-xl border p-4 text-right transition ${accountMode === "existing"
                ? "border-blue-300 bg-blue-50"
                : "border-slate-200 bg-white hover:border-slate-300"
              }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${accountMode === "existing"
                    ? "bg-blue-100 text-blue-600"
                    : "bg-slate-100 text-slate-500"
                  }`}
              >
                <UserCheck size={19} />
              </div>

              <div>
                <p className="text-sm font-bold text-slate-800">
                  حساب موجود
                </p>

                <p className="mt-0.5 text-[11px] text-slate-400">
                  استخدام حساب موجود مسبقًا
                </p>
              </div>
            </div>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => setAccountMode("new")}
            className={`rounded-xl border p-4 text-right transition ${accountMode === "new"
                ? "border-blue-300 bg-blue-50"
                : "border-slate-200 bg-white hover:border-slate-300"
              }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${accountMode === "new"
                    ? "bg-blue-100 text-blue-600"
                    : "bg-slate-100 text-slate-500"
                  }`}
              >
                <UserPlus size={19} />
              </div>

              <div>
                <p className="text-sm font-bold text-slate-800">
                  حساب جديد
                </p>

                <p className="mt-0.5 text-[11px] text-slate-400">
                  إنشاء حساب جديد
                </p>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* =====================================================
          EXISTING ACCOUNT
      ===================================================== */}

      {accountMode === "existing" && (
        <div className="space-y-5">
          <div>
            <label className={labelClass}>
              اختيار الحساب
            </label>

            <select
              value={form.accountId}
              onChange={(e) =>
                updateForm("accountId", e.target.value)
              }
              disabled={saving || accountsLoading}
              className={inputClass}
            >
              <option value="">
                {accountsLoading
                  ? "جاري تحميل الحسابات..."
                  : "اختر حسابًا"}
              </option>

              {accounts.map((account) => (
                <option key={account._id} value={account._id}>
                  {account.name ||
                    getResponsibleName(account) ||
                    `حساب ${account._id}`}
                </option>
              ))}
            </select>
          </div>

          {selectedAccount && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm">
                  <User size={18} />
                </div>

                <div>
                  <p className="text-sm font-bold text-slate-800">
                    معلومات الحساب
                  </p>

                  <p className="text-[11px] text-slate-400">
                    الحساب المحدد حاليًا
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white p-3">
                  <p className="text-[10px] font-bold text-slate-400">
                    النوع
                  </p>

                  <p className="mt-1 text-sm font-semibold text-slate-700">
                    {getAccountTypeLabel(selectedAccount)}
                  </p>
                </div>

                <div className="rounded-xl bg-white p-3">
                  <p className="text-[10px] font-bold text-slate-400">
                    المسؤول
                  </p>

                  <p className="mt-1 text-sm font-semibold text-slate-700">
                    {getResponsibleName(selectedAccount)}
                  </p>
                </div>

                {selectedAccount.phone && (
                  <div className="rounded-xl bg-white p-3">
                    <p className="text-[10px] font-bold text-slate-400">
                      الهاتف
                    </p>

                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {selectedAccount.phone}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          <SourceSelector
            accountMode={accountMode}
            sourceMode={sourceMode}
            setSourceMode={setSourceMode}
            newSource={newSource}
            updateNewSource={updateNewSource}
            currentSourceId={currentSourceId}
            updateSource={updateSource}
            selectedSource={selectedSource}
            sources={sources}
            sourcesLoading={sourcesLoading}
            saving={saving}
            creatingSource={creatingSource}
            createSource={createSource}
            inputClass={inputClass}
            labelClass={labelClass}
          />
        </div>
      )}

      {/* =====================================================
          NEW ACCOUNT
      ===================================================== */}

      {accountMode === "new" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm">
                <UserPlus size={18} />
              </div>

              <div>
                <p className="text-sm font-bold text-slate-800">
                  حساب جديد
                </p>

                <p className="text-[11px] text-slate-400">
                  أدخل معلومات الحساب
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>
                  نوع الحساب
                </label>

                <select
                  value={newAccount.type}
                  onChange={(e) =>
                    updateNewAccount("type", e.target.value)
                  }
                  disabled={saving}
                  className={inputClass}
                >
                  <option value="family">عائلي</option>
                  <option value="solo">فردي</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  الهاتف
                </label>

                <input
                  type="text"
                  value={newAccount.phone}
                  onChange={(e) =>
                    updateNewAccount("phone", e.target.value)
                  }
                  disabled={saving}
                  placeholder="رقم الهاتف"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <label className={labelClass}>
                  ملاحظات الحساب
                </label>

                <button
                  type="button"
                  onClick={addNote}
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
                >
                  + إضافة ملاحظة
                </button>
              </div>

              <div className="space-y-2">
                {notes.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-center text-xs text-slate-400">
                    لا توجد ملاحظات
                  </div>
                ) : (
                  notes.map((note, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-2"
                    >
                      <div className="flex-1">
                        <input
                          type="text"
                          value={note}
                          onChange={(e) =>
                            updateNote(index, e.target.value)
                          }
                          disabled={saving}
                          placeholder={`الملاحظة ${index + 1}`}
                          className={inputClass}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => removeNote(index)}
                        disabled={saving}
                        className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-200 text-red-500 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <SourceSelector
            accountMode={accountMode}
            sourceMode={sourceMode}
            setSourceMode={setSourceMode}
            newSource={newSource}
            updateNewSource={updateNewSource}
            currentSourceId={currentSourceId}
            updateSource={updateSource}
            selectedSource={selectedSource}
            sources={sources}
            sourcesLoading={sourcesLoading}
            saving={saving}
            creatingSource={creatingSource}
            createSource={createSource}
            inputClass={inputClass}
            labelClass={labelClass}
          />
        </div>
      )}
    </div>
  );
}
