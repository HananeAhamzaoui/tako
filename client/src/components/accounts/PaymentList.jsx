import { useEffect, useState } from "react";
import api from "../../api";
import PaymentModal from "./PaymentModal";

export default function PaymentList({ account }) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);

  // =====================================================
  // LOAD PAYMENTS
  // =====================================================

  const loadPayments = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(`/payments/account/${account._id}`);

      setPayments(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Impossible de charger les paiements.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (account?._id) {
      loadPayments();
    }
  }, [account?._id]);

  // =====================================================
  // DELETE
  // =====================================================

  const handleDelete = async (payment) => {
    const confirmed = window.confirm(
      "Voulez-vous vraiment supprimer ce paiement et son reçu ?",
    );

    if (!confirmed) return;

    try {
      await api.delete(`/payments/${payment._id}`);

      setPayments((prev) => prev.filter((item) => item._id !== payment._id));
    } catch (err) {
      alert(
        err.response?.data?.message || "Impossible de supprimer le paiement.",
      );
    }
  };

  // =====================================================
  // FORMAT
  // =====================================================

  const formatAmount = (amount) => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "MAD",
    }).format(amount);
  };

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("fr-FR");
  };

  const getMethodLabel = (method) => {
    const labels = {
      espece: "Espèce",
      cheque: "Chèque",
      virement: "Virement",
      versement: "Versement",
    };

    return labels[method] || method;
  };

  // =====================================================
  // TOTAL
  // =====================================================

  const totalPaid = payments.reduce(
    (total, payment) => total + Number(payment.amount || 0),
    0,
  );

  const remaining = Number(account?.agreedPrice || 0) - totalPaid;

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="rounded-2xl bg-white shadow-sm">
      {/* HEADER */}

      <div className="flex items-center justify-between border-b px-6 py-5">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Paiements</h2>

          <div className="mt-1 flex gap-5 text-sm text-gray-500">
            <span>
              Total payé :{" "}
              <strong className="text-gray-900">
                {formatAmount(totalPaid)}
              </strong>
            </span>

            <span>
              Reste :{" "}
              <strong className="text-gray-900">
                {formatAmount(Math.max(remaining, 0))}
              </strong>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingPayment(null);
            setShowModal(true);
          }}
          className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          + Ajouter un paiement
        </button>
      </div>

      {/* CONTENT */}

      {loading ? (
        <div className="px-6 py-10 text-center text-sm text-gray-500">
          Chargement...
        </div>
      ) : error ? (
        <div className="px-6 py-10 text-center text-sm text-red-500">
          {error}
        </div>
      ) : payments.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm text-gray-500">Aucun paiement enregistré.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-left text-gray-500">
                <th className="px-6 py-3 font-medium">Date</th>

                <th className="px-6 py-3 font-medium">Mode</th>

                <th className="px-6 py-3 font-medium">Banque</th>

                <th className="px-6 py-3 font-medium">Référence</th>

                <th className="px-6 py-3 text-right font-medium">Montant</th>

                <th className="px-6 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>

            <tbody>
              {payments.map((payment) => (
                <tr
                  key={payment._id}
                  className="border-b last:border-0 hover:bg-gray-50"
                >
                  <td className="px-6 py-4 text-gray-700">
                    {formatDate(payment.paymentDate)}
                  </td>

                  <td className="px-6 py-4">
                    <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                      {getMethodLabel(payment.method)}
                    </span>
                  </td>

                  <td className="px-6 py-4 text-gray-700">
                    {payment.bank || "-"}
                  </td>

                  <td className="px-6 py-4 text-gray-700">
                    {payment.method === "cheque"
                      ? payment.chequeNumber || "-"
                      : payment.reference || "-"}
                  </td>

                  <td className="px-6 py-4 text-right font-medium text-gray-900">
                    {formatAmount(payment.amount)}
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex justify-end gap-2">
                      {/* RECEIPT */}

                      {payment.receiptId && (
                        <button
                          type="button"
                          onClick={() =>
                            window.open(
                              `/receipts/${payment.receiptId._id}`,
                              "_blank",
                            )
                          }
                          className="rounded-md px-3 py-1.5 text-xs font-medium text-green-600 hover:bg-green-50"
                        >
                          Reçu
                        </button>
                      )}

                      {/* EDIT */}

                      <button
                        type="button"
                        onClick={() => {
                          setEditingPayment(payment);
                          setShowModal(true);
                        }}
                        className="rounded-md px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50"
                      >
                        Modifier
                      </button>

                      {/* DELETE */}

                      <button
                        type="button"
                        onClick={() => handleDelete(payment)}
                        className="rounded-md px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                      >
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL */}

      {showModal && (
        <PaymentModal
          account={account}
          payment={editingPayment}
          onClose={() => {
            setShowModal(false);
            setEditingPayment(null);
          }}
          onSaved={() => {
            loadPayments();
          }}
        />
      )}
    </div>
  );
}
