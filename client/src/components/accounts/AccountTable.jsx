import { useEffect, useState } from "react";
import api from "../../api";
import PaymentModal from "./PaymentModal";

export default function AccountTable({ tripId, refresh, setRefresh, onEdit }) {
  const [accounts, setAccounts] = useState([]);

  const [paymentOpen, setPaymentOpen] = useState(false);

  const [selectedAccount, setSelectedAccount] = useState(null);

  const [receiptsOpen, setReceiptsOpen] = useState(false);

  const [selectedReceipts, setSelectedReceipts] = useState([]);

  // =====================================================
  // LOAD
  // =====================================================

  const load = async () => {
    if (!tripId) {
      setAccounts([]);

      return;
    }

    try {
      const res = await api.get(`/accounts?tripId=${tripId}`);

      setAccounts(res.data);
    } catch (error) {
      console.error("LOAD ACCOUNTS ERROR:", error);
    }
  };

  useEffect(() => {
    load();
  }, [tripId, refresh]);

  // =====================================================
  // DELETE
  // =====================================================

  const remove = async (id) => {
    const confirmed = window.confirm("هل أنت متأكد من حذف هذا الحساب؟");

    if (!confirmed) return;

    try {
      await api.delete(`/accounts/${id}`);

      load();
    } catch (error) {
      console.error(error);

      alert(error.response?.data?.message || "حدث خطأ أثناء الحذف");
    }
  };

  // =====================================================
  // RESPONSIBLE NAME
  // =====================================================

  const getResponsibleName = (account) => {
    const customer = account?.responsibleCustomerId;

    if (!customer) {
      return "غير محدد";
    }

    const firstName = customer.frFirstName || customer.arFirstName || "";

    const lastName = customer.frLastName || customer.arLastName || "";

    return `${firstName} ${lastName}`.trim() || "غير محدد";
  };

  // =====================================================
  // FORMAT MONEY
  // =====================================================

  const formatAmount = (amount) => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "MAD",
    }).format(amount || 0);
  };

  // =====================================================
  // OPEN PAYMENT
  // =====================================================

  const openPayment = (account) => {
    setSelectedAccount(account);
    setPaymentOpen(true);
  };

  // =====================================================
  // OPEN RECEIPTS
  // =====================================================

  const openReceipts = async (account) => {
    try {
      const res = await api.get(`/payments/account/${account._id}`);

      setSelectedReceipts(res.data.payments || []);

      setReceiptsOpen(true);
    } catch (error) {
      console.error(error);

      alert("Impossible de charger les reçus.");
    }
  };

  // =====================================================
  // PDF
  // =====================================================

  const openPdf = async (receiptId) => {
    try {
      const response = await api.get(`/receipts/${receiptId}/pdf`, {
        responseType: "blob",
      });

      const blob = new Blob([response.data], {
        type: "application/pdf",
      });

      const url = window.URL.createObjectURL(blob);

      window.open(url, "_blank", "noopener,noreferrer");

      // Give browser time to open it before cleaning URL
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 10000);
    } catch (error) {
      console.error("OPEN PDF ERROR:", error);

      alert(
        error.response?.data?.message || "Impossible d'ouvrir le reçu PDF.",
      );
    }
  };

  // =====================================================
  // EMPTY
  // =====================================================

  if (accounts.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
        لا توجد حسابات لهذه الرحلة
      </div>
    );
  }

  return (
    <>
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-right text-sm">
          <thead className="border-b border-gray-200 bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold text-gray-600">المسؤول</th>

              <th className="px-4 py-3 font-semibold text-gray-600">النوع</th>

              <th className="px-4 py-3 font-semibold text-gray-600">الهاتف</th>

              <th className="px-4 py-3 font-semibold text-gray-600">السعر</th>

              <th className="px-4 py-3 font-semibold text-gray-600">المدفوع</th>

              <th className="px-4 py-3 font-semibold text-gray-600">المتبقي</th>

              <th className="px-4 py-3 font-semibold text-gray-600">الحالة</th>

              <th className="px-4 py-3 font-semibold text-gray-600">إجراءات</th>
            </tr>
          </thead>

          <tbody>
            {accounts.map((account) => {
              const summary = account.paymentSummary || {};

              const totalAgreedPrice =
                summary.totalAgreedPrice ?? account.totalAgreedPrice ?? 0;

              const totalPaid = summary.totalPaid || 0;

              const remaining =
                summary.remaining ?? Math.max(totalAgreedPrice - totalPaid, 0);

              const isFullyPaid = summary.isFullyPaid ?? remaining === 0;

              return (
                <tr
                  key={account._id}
                  className="border-b border-gray-100 hover:bg-gray-50"
                >
                  {/* RESPONSIBLE */}

                  <td className="px-4 py-3 font-medium text-gray-800">
                    {getResponsibleName(account)}
                  </td>

                  {/* TYPE */}

                  <td className="px-4 py-3">
                    <span className="rounded-md bg-gray-100 px-2 py-1 text-xs">
                      {account.type === "family" ? "عائلة" : "فرد"}
                    </span>
                  </td>

                  {/* PHONE */}

                  <td className="px-4 py-3 text-gray-700">{account.phone}</td>

                  {/* AGREED */}

                  <td className="px-4 py-3">
                    {formatAmount(totalAgreedPrice)}
                  </td>

                  {/* PAID */}

                  <td className="px-4 py-3 font-medium">
                    {formatAmount(totalPaid)}
                  </td>

                  {/* REMAINING */}

                  <td className="px-4 py-3 font-medium">
                    {formatAmount(remaining)}
                  </td>

                  {/* STATUS */}

                  <td className="px-4 py-3">
                    {isFullyPaid ? (
                      <span className="rounded-md bg-green-100 px-2 py-1 text-xs text-green-700">
                        مدفوع بالكامل
                      </span>
                    ) : (
                      <span className="rounded-md bg-orange-100 px-2 py-1 text-xs text-orange-700">
                        غير مكتمل
                      </span>
                    )}
                  </td>

                  {/* ACTIONS */}

                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {!isFullyPaid && (
                        <button
                          onClick={() => openPayment(account)}
                          className="rounded-md bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800"
                        >
                          + إضافة دفعة
                        </button>
                      )}

                      <button
                        onClick={() => openReceipts(account)}
                        className="rounded-md border border-blue-200 px-3 py-1.5 text-xs text-blue-600 hover:bg-blue-50"
                      >
                        الوصولات
                      </button>

                      <button
                        onClick={() => onEdit(account)}
                        className="rounded-md border border-gray-300 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100"
                      >
                        تعديل
                      </button>

                      <button
                        onClick={() => remove(account._id)}
                        className="rounded-md border border-red-200 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                      >
                        حذف
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ================================================= */}
      {/* PAYMENT MODAL */}
      {/* ================================================= */}

      {paymentOpen && selectedAccount && (
        <PaymentModal
          account={selectedAccount}
          onClose={() => {
            setPaymentOpen(false);
            setSelectedAccount(null);
          }}
          onSaved={() => {
            setPaymentOpen(false);
            setSelectedAccount(null);

            setRefresh((prev) => !prev);
          }}
        />
      )}

      {/* ================================================= */}
      {/* RECEIPTS MODAL */}
      {/* ================================================= */}

      {receiptsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold">الوصولات</h2>

              <button
                onClick={() => setReceiptsOpen(false)}
                className="text-xl text-gray-400"
              >
                ×
              </button>
            </div>

            <div className="max-h-[70vh] overflow-y-auto p-6">
              {selectedReceipts.length === 0 ? (
                <div className="py-8 text-center text-sm text-gray-500">
                  لا توجد وصولات
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedReceipts.map((payment) => (
                    <div
                      key={payment._id}
                      className="flex items-center justify-between rounded-lg border p-4"
                    >
                      <div>
                        <div className="font-medium">
                          {payment.receiptId?.receiptNumber || "Reçu"}
                        </div>

                        <div className="mt-1 text-sm text-gray-500">
                          {formatAmount(payment.amount)}

                          {" • "}

                          {payment.method}
                        </div>

                        <div className="text-xs text-gray-400">
                          {payment.paymentDate
                            ? new Date(payment.paymentDate).toLocaleDateString(
                                "fr-FR",
                              )
                            : ""}
                        </div>
                      </div>

                      {payment.receiptId && (
                        <button
                          onClick={() => openPdf(payment.receiptId._id)}
                          className="rounded-lg bg-black px-4 py-2 text-xs font-medium text-white hover:bg-gray-800"
                        >
                          Voir PDF
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
