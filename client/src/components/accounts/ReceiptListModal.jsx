import { useEffect, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  FileText,
  Loader2,
  ReceiptText,
  X,
} from "lucide-react";

import Swal from "sweetalert2";
import api from "../../api";

// =====================================================
// HELPERS
// =====================================================

const formatMoney = (value) => {
  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const getPaymentMethodLabel = (method) => {
  const labels = {
    cheque: "Chèque",
    virement: "Virement",
    versement: "Versement",
    espece: "Espèces",
    cash: "Espèces",
  };

  return labels[method] || method || "—";
};

const getReceiptNumber = (receipt) =>
  receipt?.receiptNumber ||
  receipt?.number ||
  receipt?.reference ||
  receipt?.code ||
  "—";

const getReceiptId = (receipt) => receipt?._id || receipt?.id || null;

// =====================================================
// COMPONENT
// =====================================================

export default function ReceiptListModal({ account, onClose }) {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [openingReceipt, setOpeningReceipt] = useState(null);

  // =====================================================
  // LOAD
  // =====================================================

  const loadReceipts = async () => {
    if (!account?._id) return;

    try {
      setLoading(true);
      setError("");

      const response = await api.get(`/receipts/account/${account._id}`);

      const data = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.receipts)
          ? response.data.receipts
          : [];

      setReceipts(data);
    } catch (err) {
      console.error("Failed to load receipts:", err);

      setReceipts([]);

      setError(err?.response?.data?.message || "تعذر تحميل الإيصالات.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReceipts();
  }, [account?._id]);

  // =====================================================
  // ESC
  // =====================================================

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  // =====================================================
  // OPEN PDF
  // =====================================================

  const openReceipt = async (receipt) => {
    const receiptId = getReceiptId(receipt);

    if (!receiptId) return;

    try {
      setOpeningReceipt(receiptId);

      const response = await api.get(`/receipts/${receiptId}/pdf`, {
        responseType: "blob",
      });

      const blob = new Blob([response.data], {
        type: "application/pdf",
      });

      const url = URL.createObjectURL(blob);

      window.open(url, "_blank", "noopener,noreferrer");

      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 60000);
    } catch (err) {
      console.error("Open receipt error:", err);

      await Swal.fire({
        icon: "error",
        title: "خطأ",
        text: "تعذر فتح الإيصال.",
        confirmButtonText: "حسنا",
        confirmButtonColor: "#0f172a",
      });
    } finally {
      setOpeningReceipt(null);
    }
  };

  // =====================================================
  // TOTAL
  // =====================================================

  const total = receipts.reduce(
    (sum, receipt) => sum + Number(receipt?.amount || 0),
    0,
  );

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div
        dir="rtl"
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        {/* =====================================================
            HEADER
        ===================================================== */}

        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <ReceiptText size={19} />
            </div>

            <div>
              <h2 className="text-base font-bold text-slate-900">الإيصالات</h2>

              <p className="mt-0.5 text-xs text-slate-400">
                {receipts.length} إيصال
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={19} />
          </button>
        </div>

        {/* =====================================================
            SUMMARY
        ===================================================== */}

        <div className="border-b border-slate-100 bg-slate-50/60 px-5 py-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex items-center gap-2 text-slate-400">
                <FileText size={15} />

                <span className="text-[11px] font-medium">Nombre</span>
              </div>

              <p className="mt-1 text-sm font-bold text-slate-800">
                {receipts.length}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex items-center gap-2 text-slate-400">
                <CircleDollarSign size={15} />

                <span className="text-[11px] font-medium">Total</span>
              </div>

              <p className="mt-1 text-sm font-bold text-slate-800">
                {formatMoney(total)} DH
              </p>
            </div>
          </div>
        </div>

        {/* =====================================================
            CONTENT
        ===================================================== */}

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {loading ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center">
              <Loader2 size={27} className="animate-spin text-slate-400" />

              <p className="mt-3 text-sm text-slate-500">
                جاري تحميل الإيصالات...
              </p>
            </div>
          ) : error ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-500">
                <FileText size={22} />
              </div>

              <p className="mt-4 text-sm font-semibold text-slate-700">
                {error}
              </p>

              <button
                type="button"
                onClick={loadReceipts}
                className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
              >
                إعادة المحاولة
              </button>
            </div>
          ) : receipts.length === 0 ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <ReceiptText size={25} />
              </div>

              <h3 className="mt-4 text-sm font-bold text-slate-800">
                لا توجد إيصالات
              </h3>

              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                لا توجد إيصالات مرتبطة بالمدفوعات الخاصة بهذا الحساب.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {receipts.map((receipt) => {
                const receiptId = getReceiptId(receipt);

                return (
                  <div
                    key={receiptId}
                    className="group rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-slate-300 hover:shadow-sm"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                          <CheckCircle2 size={20} />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-800">
                            {getReceiptNumber(receipt)}
                          </p>

                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays size={12} />
                              {formatDate(
                                receipt.issueDate || receipt.createdAt,
                              )}
                            </span>

                            <span className="text-slate-300">•</span>

                            <span>
                              {getPaymentMethodLabel(
                                receipt.paymentMethod || receipt.method,
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:justify-end">
                        <div className="text-right">
                          <p className="text-sm font-bold text-slate-900">
                            {formatMoney(receipt.amount)} DH
                          </p>

                          <p className="mt-0.5 text-[10px] text-slate-400">
                            Montant
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => openReceipt(receipt)}
                          disabled={!receiptId || openingReceipt === receiptId}
                          className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {openingReceipt === receiptId ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <FileText size={14} />
                          )}
                          PDF
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* =====================================================
            FOOTER
        ===================================================== */}

        <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Total des reçus</span>

            <span className="text-sm font-bold text-slate-800">
              {formatMoney(total)} DH
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
