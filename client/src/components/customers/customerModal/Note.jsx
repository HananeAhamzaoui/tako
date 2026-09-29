import { StickyNote, X } from "lucide-react";

export default function Note({
  form,
  updateForm,
  saving,
  inputClass,
}) {
  const notes = Array.isArray(form.note)
    ? form.note
    : form.note
      ? [form.note]
      : [];

  const addNote = () => {
    updateForm("note", [...notes, ""]);
  };

  const updateNote = (index, value) => {
    const updatedNotes = [...notes];

    updatedNotes[index] = value;

    updateForm("note", updatedNotes);
  };

  const removeNote = (index) => {
    const updatedNotes = notes.filter(
      (_, noteIndex) => noteIndex !== index,
    );

    updateForm("note", updatedNotes);
  };

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <StickyNote size={19} />
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-800">
              ملاحظات
            </h3>

            <p className="mt-0.5 text-[11px] text-slate-400">
              أضف أي معلومات إضافية عن المعتمر
            </p>
          </div>
        </div>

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
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-center text-xs text-slate-400">
            لا توجد ملاحظات
          </div>
        ) : (
          notes.map((note, index) => (
            <div
              key={index}
              className="flex items-start gap-2"
            >
              <input
                type="text"
                value={note}
                onChange={(e) =>
                  updateNote(index, e.target.value)
                }
                disabled={saving}
                placeholder={`الملاحظة ${index + 1}`}
                className={`${inputClass} flex-1`}
              />

              <button
                type="button"
                onClick={() => removeNote(index)}
                disabled={saving}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-200 text-red-500 transition hover:bg-red-50 disabled:opacity-50"
              >
                <X size={16} />
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
}