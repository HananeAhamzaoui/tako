import { FileText } from "lucide-react";

// =====================================================
// CONFIGURATION
// =====================================================

// Hide technical fields at every nesting level.
const HIDDEN_FIELDS = new Set([
  "__v",
  "createdAt",
  "updatedAt",
]);

// =====================================================
// FIELD LABELS
// Keep field names exactly as stored in the database.
// =====================================================

const prettifyField = (field) => String(field);

// =====================================================
// VALUE HELPERS
// =====================================================

const isObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  !(value instanceof Date);

const isContainer = (value) =>
  Array.isArray(value) || isObject(value);

const visibleEntries = (value) =>
  Object.entries(value || {})
    .filter(([key]) => !HIDDEN_FIELDS.has(key))
    .sort(([a], [b]) =>
      a.localeCompare(b, undefined, {
        sensitivity: "base",
        numeric: true,
      }),
    );

// =====================================================
// DATE FORMATTING
// Format: DD/MM/YYYY HH:mm:ss
// =====================================================

const formatDate = (date, includeTime = true) => {
  const datePart = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);

  if (!includeTime) {
    return datePart;
  }

  const timePart = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);

  return `${datePart} ${timePart}`;
};

// =====================================================
// FORMAT PRIMITIVE VALUES
// =====================================================

const formatPrimitive = (value, field = "") => {
  if (value === null || value === undefined || value === "") {
    return "فارغ";
  }

  if (typeof value === "boolean") {
    return value ? "نعم" : "لا";
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? String(value)
      : formatDate(value);
  }

  // Format ISO dates only for fields that look date-related.
  if (
    typeof value === "string" &&
    /date|time|At$/i.test(field) &&
    /^\d{4}-\d{2}-\d{2}(T.*)?$/.test(value)
  ) {
    const parsed = new Date(value);

    if (!Number.isNaN(parsed.getTime())) {
      return formatDate(parsed, value.includes("T"));
    }
  }

  if (typeof value === "object") {
    return String(value);
  }

  return String(value);
};

// =====================================================
// RECURSIVE VALUE DISPLAY
// =====================================================

function AuditValue({ value, field = "", depth = 0 }) {
  if (value === null || value === undefined || value === "") {
    return <span className="text-slate-400">فارغ</span>;
  }

  if (!isContainer(value)) {
    return (
      <span className="whitespace-pre-wrap break-words">
        {formatPrimitive(value, field)}
      </span>
    );
  }

  const entries = Array.isArray(value)
    ? value.map((item, index) => [String(index), item])
    : visibleEntries(value);

  if (entries.length === 0) {
    return (
      <span className="text-sm text-slate-400">
        لا توجد بيانات
      </span>
    );
  }

  return (
    <div className="space-y-2">
      {entries.map(([key, item]) => {
        const isArray = Array.isArray(value);

        const label = isArray
          ? `${prettifyField(field)} ${Number(key) + 1} `
          : prettifyField(key);

        return (
          <div
            key={key}
            className={
              depth === 0
                ? "rounded-lg border border-slate-200 bg-white p-3"
                : "rounded-lg bg-slate-50 p-3"
            }
          >
            <div className="mb-2 text-sm font-semibold text-slate-700">
              {label}
            </div>

            <AuditValue
              value={item}
              field={isArray ? field : key}
              depth={depth + 1}
            />
          </div>
        );
      })}
    </div>
  );
}

// =====================================================
// RECURSIVE CHANGE DETECTION
// =====================================================

const MISSING = Symbol("MISSING");

const valuesEqual = (a, b) => {
  if (a === MISSING || b === MISSING) {
    return a === b;
  }

  if (a === b) return true;

  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }

  if (isContainer(a) && isContainer(b)) {
    if (Array.isArray(a) !== Array.isArray(b)) {
      return false;
    }

    const aEntries = Array.isArray(a)
      ? a.map((value, index) => [String(index), value])
      : visibleEntries(a);

    const bEntries = Array.isArray(b)
      ? b.map((value, index) => [String(index), value])
      : visibleEntries(b);

    if (aEntries.length !== bEntries.length) {
      return false;
    }

    return aEntries.every(([key, value]) => {
      const other = bEntries.find(
        ([otherKey]) => otherKey === key,
      );

      return (
        other !== undefined &&
        valuesEqual(value, other[1])
      );
    });
  }

  return false;
};

const getChangedFields = (oldData, newData) => {
  const changes = [];

  const compare = (oldValue, newValue, path = []) => {
    if (valuesEqual(oldValue, newValue)) {
      return;
    }

    // Recursively compare objects and arrays.
    if (
      oldValue !== MISSING &&
      newValue !== MISSING &&
      isContainer(oldValue) &&
      isContainer(newValue) &&
      Array.isArray(oldValue) === Array.isArray(newValue)
    ) {
      const oldEntries = Array.isArray(oldValue)
        ? oldValue.map((value, index) => [String(index), value])
        : visibleEntries(oldValue);

      const newEntries = Array.isArray(newValue)
        ? newValue.map((value, index) => [String(index), value])
        : visibleEntries(newValue);

      const keys = new Set([
        ...oldEntries.map(([key]) => key),
        ...newEntries.map(([key]) => key),
      ]);

      for (const key of keys) {
        if (
          !Array.isArray(oldValue) &&
          HIDDEN_FIELDS.has(key)
        ) {
          continue;
        }

        const oldEntry = oldEntries.find(
          ([entryKey]) => entryKey === key,
        );

        const newEntry = newEntries.find(
          ([entryKey]) => entryKey === key,
        );

        compare(
          oldEntry ? oldEntry[1] : MISSING,
          newEntry ? newEntry[1] : MISSING,
          [...path, key],
        );
      }

      return;
    }

    changes.push({
      path,
      oldValue,
      newValue,
    });
  };

  compare(oldData ?? MISSING, newData ?? MISSING);

  return changes;
};

// =====================================================
// CHANGE VALUE DISPLAY
// =====================================================

function ChangeValue({ value, field }) {
  if (value === MISSING) {
    return (
      <span className="italic text-slate-400">
        غير موجود
      </span>
    );
  }

  return <AuditValue value={value} field={field} />;
}

// =====================================================
// SECTION HEADER
// =====================================================

function SectionHeader({ children, color = "slate" }) {
  const colorClasses = {
    slate: "text-slate-700",
    red: "text-red-700",
    green: "text-emerald-700",
  };

  return (
    <div
      className={`mb - 4 flex items - center gap - 2 text - sm font - semibold ${colorClasses[color] || colorClasses.slate
        } `}
    >
      <FileText size={16} />
      {children}
    </div>
  );
}

// =====================================================
// SNAPSHOT DISPLAY: CREATE / DELETE
// =====================================================

function Snapshot({ data, action }) {
  const isDelete = action === "DELETE";

  const fields =
    data && isObject(data) ? visibleEntries(data) : [];

  return (
    <div
      className={`rounded - xl p - 4 ${isDelete ? "bg-red-50/50" : "bg-slate-50"
        } `}
    >
      <SectionHeader color={isDelete ? "red" : "slate"}>
        {isDelete
          ? "البيانات التي تم حذفها"
          : "البيانات التي تم إنشاؤها"}
      </SectionHeader>

      {fields.length > 0 ? (
        <div className="space-y-3" dir="ltr">
          {fields.map(([field, value]) => (
            <div
              key={field}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="mb-3 font-semibold text-slate-700">
                {prettifyField(field)}
              </div>

              <AuditValue value={value} field={field} />
            </div>
          ))}
        </div>
      ) : (
        <div className="text-sm text-slate-400">
          لا توجد بيانات متاحة.
        </div>
      )}
    </div>
  );
}

// =====================================================
// UPDATE DISPLAY
// =====================================================

function Changes({ oldData, newData }) {
  const changes = getChangedFields(oldData, newData);

  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <SectionHeader>الحقول التي تم تغييرها</SectionHeader>

      {changes.length === 0 ? (
        <div className="text-sm text-slate-400">
          لم يتم اكتشاف أي تغييرات.
        </div>
      ) : (
        <div className="space-y-3" dir="ltr">
          {changes.map((change, index) => {
            const field = change.path.at(-1) || "data";

            const pathLabel = change.path
              .map((part) =>
                /^\d+$/.test(part)
                  ? `#${Number(part) + 1} `
                  : prettifyField(part),
              )
              .join(" / ");

            return (
              <div
                key={`${pathLabel} -${index} `}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700">
                  {pathLabel}
                </div>

                <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2">
                  <div className="min-w-0 rounded-lg bg-red-50 p-3">
                    <div className="mb-2 text-xs font-semibold text-red-700">
                      القيمة القديمة
                    </div>

                    <div className="break-words text-sm text-red-800">
                      <ChangeValue
                        value={change.oldValue}
                        field={field}
                      />
                    </div>
                  </div>

                  <div className="min-w-0 rounded-lg bg-emerald-50 p-3">
                    <div className="mb-2 text-xs font-semibold text-emerald-700">
                      القيمة الجديدة
                    </div>

                    <div className="break-words text-sm text-emerald-800">
                      <ChangeValue
                        value={change.newValue}
                        field={field}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function AuditLogDetails({ log }) {
  if (log?.action === "CREATE") {
    return (
      <Snapshot data={log.newData} action="CREATE" />
    );
  }

  if (log?.action === "DELETE") {
    return (
      <Snapshot data={log.oldData} action="DELETE" />
    );
  }

  return (
    <Changes
      oldData={log?.oldData}
      newData={log?.newData}
    />
  );
}