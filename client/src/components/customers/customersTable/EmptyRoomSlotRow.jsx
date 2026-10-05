import { Plus } from "lucide-react";

export default function EmptyRoomSlotRow({
  roomStyle,
  onAddCustomer,
}) {
  return (
    <tr
      className={`border-b ${roomStyle?.border ||
        "border-slate-200"
        } ${roomStyle?.row ||
        "bg-white"
        }`}
    >
      <td
        className={`sticky right-0 z-10 px-3 py-3 ${roomStyle?.sticky ||
          "bg-white"
          }`}
      />

      <td
        colSpan={14}
        className="px-3 py-3"
      >
        <button
          type="button"
          onClick={onAddCustomer}
          className="flex w-full items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white/70 px-4 py-3 text-sm font-medium text-slate-500 transition hover:border-slate-400 hover:bg-white hover:text-slate-700"
        >
          <Plus className="h-4 w-4" />

          إضافة معتمر إلى الغرفة
        </button>
      </td>

      <td className="px-3 py-3" />
    </tr>
  );
}