import { useEffect, useState } from "react";
import api from "../../api";

export default function ReceiptListModal({ account, onClose }) {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);

  // =====================================================
  // LOAD RECEIPTS
  // =====================================================

  useEffect(() => {
    const loadReceipts = async () => {
      try {
        const res = await api.get(`/receipts/account/${account._id}`);

        setReceipts(res.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    loadReceipts();
  }, [account._id]);

  // =====================================================
  // FORMAT
  // =====================================================

  const formatAmount = (amount) => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "MAD",
    }).format(Number(amount || 0));
  };

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("fr-FR");
  };

  // =====================================================
  // OPEN RECEIPT
  // =====================================================

  const openReceipt = async (receiptId) => {
    try {
      const response = await api.get(`/receipts/${receiptId}/pdf`, {
        responseType: "blob",
      });

      const blob = new Blob([response.data], {
        type: "application/pdf",
      });

      const url = window.URL.createObjectURL(blob);

      window.open(url, "_blank");

      setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 10000);
    } catch (error) {
      console.error(error);

      alert("Impossible d'ouvrir le reçu.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl">
        {/* HEADER */}

        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">الإيصالات</h2>

            <p className="mt-1 text-sm text-gray-500">
              {account?.responsibleCustomerId?.frFirstName ||
                account?.responsibleCustomerId?.arFirstName ||
                ""}{" "}
              {account?.responsibleCustomerId?.frLastName ||
                account?.responsibleCustomerId?.arLastName ||
                ""}
            </p>
          </div>

          <button
            onClick={onClose}
            className="text-xl text-gray-400 hover:text-gray-700"
          >
            ×
          </button>
        </div>

        {/* CONTENT */}

        <div className="max-h-[70vh] overflow-y-auto p-6">
          {loading && (
            <div className="py-8 text-center text-sm text-gray-500">
              Chargement...
            </div>
          )}

          {!loading && receipts.length === 0 && (
            <div className="rounded-lg bg-gray-50 p-8 text-center text-sm text-gray-500">
              لا توجد إيصالات
            </div>
          )}

          {!loading &&
            receipts.map((receipt) => (
              <div
                key={receipt._id}
                className="mb-3 flex items-center justify-between rounded-xl border border-gray-200 p-4"
              >
                <div>
                  <div className="font-semibold text-gray-900">
                    {receipt.receiptNumber}
                  </div>

                  <div className="mt-1 text-sm text-gray-500">
                    {formatDate(receipt.issueDate)}
                  </div>

                  <div className="mt-1 text-sm text-gray-700">
                    {receipt.paymentId?.method === "espece" && "Espèce"}

                    {receipt.paymentId?.method === "cheque" && "Chèque"}

                    {receipt.paymentId?.method === "virement" && "Virement"}

                    {receipt.paymentId?.method === "versement" && "Versement"}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-semibold">
                    {formatAmount(receipt.amount)}
                  </span>

                  <button
                    onClick={() => openReceipt(receipt._id)}
                    className="rounded-lg bg-black px-3 py-2 text-xs font-medium text-white hover:bg-gray-800"
                  >
                    Voir PDF
                  </button>
                </div>
              </div>
            ))}
        </div>

        {/* FOOTER */}

        <div className="flex justify-end border-t px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
