import {
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react";

export default function FilterableHeader({
  label,
  filterKey,
  filterValue,
  onFilterChange,
  onSort,
  sortConfig,
  align = "right",
  className = "",
  filterType = "text",
  options = [],
}) {
  const isActiveSort =
    sortConfig?.key === filterKey &&
    sortConfig?.direction;

  return (
    <th
      className={`px-3 py-3 text-${align} ${className}`}
    >
      <div className="space-y-2">

        <div className="flex items-center justify-between gap-2">
          <span className="whitespace-nowrap text-xs font-semibold text-slate-700">
            {label}
          </span>

          <button
            type="button"
            onClick={() => onSort(filterKey)}
            className="rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            title="ترتيب"
          >
            {isActiveSort ? (
              sortConfig.direction === "asc" ? (
                <ArrowUp className="h-4 w-4" />
              ) : (
                <ArrowDown className="h-4 w-4" />
              )
            ) : (
              <ArrowUpDown className="h-4 w-4" />
            )}
          </button>
        </div>

        {filterType === "select" ? (
          <select
            value={filterValue || ""}
            onChange={(event) =>
              onFilterChange(
                filterKey,
                event.target.value
              )
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none transition focus:border-slate-400"
          >
            <option value="">
              الكل
            </option>

            {options.map((option) => (
              <option
                key={option}
                value={option}
              >
                {option}
              </option>
            ))}
          </select>
        ) : (
          <input
            type="text"
            value={filterValue || ""}
            onChange={(event) =>
              onFilterChange(
                filterKey,
                event.target.value
              )
            }
            placeholder="بحث..."
            className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none placeholder:text-slate-400 focus:border-slate-400"
          />
        )}

      </div>
    </th>
  );
}