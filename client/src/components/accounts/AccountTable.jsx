import { Fragment, useEffect, useState } from "react";

import Swal from "sweetalert2";

import api from "../../api";
import PaymentModal from "./PaymentModal";

export default function AccountTable({ tripId, refresh, setRefresh, onEdit }) {
  // =====================================================
  // PERMISSIONS
  // =====================================================

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  })();

  const permissions = Array.isArray(user?.permissions)
    ? user.permissions
    : Array.isArray(user?.role?.permissions)
      ? user.role.permissions
      : [];

  const hasPermission = (key) =>
    permissions.some((item) =>
      typeof item === "string" ? item === key : item?.key === key,
    );

  const canCreatePayments = hasPermission("payments.create");
  const canReadReceipts = hasPermission("receipts.read");
  const canDeletePayments = hasPermission("payments.delete");
  const canDeleteAccounts = hasPermission("accounts.delete");

  // =====================================================
  // STATE
  // =====================================================

  const [accounts, setAccounts] = useState([]);

  const [paymentOpen, setPaymentOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);

  const [receiptsOpen, setReceiptsOpen] = useState(false);
  const [selectedReceipts, setSelectedReceipts] = useState([]);
  const [selectedReceiptAccount, setSelectedReceiptAccount] = useState(null);
  const [deletingPayment, setDeletingPayment] = useState(null);

  const [expandedAccounts, setExpandedAccounts] = useState({});

  // =====================================================
  // TOGGLE ACCOUNT
  // =====================================================

  const toggleAccount = (accountId) => {
    setExpandedAccounts((prev) => ({
      ...prev,
      [accountId]: !prev[accountId],
    }));
  };

  // =====================================================
  // LOAD ACCOUNTS
  // =====================================================

  const load = async () => {
    if (!tripId) {
      setAccounts([]);
      return;
    }

    try {
      const res = await api.get(`/accounts?tripId=${tripId}`);

      setAccounts(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("LOAD ACCOUNTS ERROR:", error);

      setAccounts([]);
    }
  };

  useEffect(() => {
    load();
  }, [tripId, refresh]);

  // =====================================================
  // DELETE ACCOUNT
  // =====================================================

  const remove = async (id) => {
    if (!canDeleteAccounts) {
      return;
    }

    const confirmed = window.confirm("هل أنت متأكد من حذف هذا الحساب؟");

    if (!confirmed) {
      return;
    }

    try {
      await api.delete(`/accounts/${id}`);

      await load();

      if (setRefresh) {
        setRefresh((prev) => !prev);
      }
    } catch (error) {
      console.error("DELETE ACCOUNT ERROR:", error);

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
  // CUSTOMER NAME
  // =====================================================

  const getCustomerName = (customer) => {
    if (!customer) {
      return "غير محدد";
    }

    const firstName = customer.frFirstName || customer.arFirstName || "";

    const lastName = customer.frLastName || customer.arLastName || "";

    return `${firstName} ${lastName}`.trim() || "غير محدد";
  };

  // =====================================================
  // PROGRAM NAME
  // =====================================================

  const getProgramName = (customer) => {
    if (!customer?.programId) {
      return "غير محدد";
    }

    if (typeof customer.programId === "object") {
      return customer.programId.name || customer.programId.title || "غير محدد";
    }

    return "غير محدد";
  };

  // =====================================================
  // FORMAT MONEY
  // =====================================================

  const formatAmount = (amount) => {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "MAD",
    }).format(Number(amount) || 0);
  };

  // =====================================================
  // SOURCE
  // =====================================================

  const getSourceName = (account) => {
    const source = account?.sourceId;

    if (!source || typeof source !== "object") {
      return "غير محدد";
    }

    return source.name || source.title || "غير محدد";
  };

  const getSourcePhone = (account) => {
    const source = account?.sourceId;

    if (!source || typeof source !== "object") {
      return "—";
    }

    return source.phone || source.telephone || "—";
  };

  // =====================================================
  // NOTES
  // =====================================================

  const getNotes = (account) => {
    if (Array.isArray(account?.note)) {
      return account.note.filter(
        (note) => typeof note === "string" && note.trim(),
      );
    }

    if (typeof account?.note === "string" && account.note.trim()) {
      return [account.note.trim()];
    }

    return [];
  };

  // =====================================================
  // ROOM ID
  // =====================================================

  const getRoomId = (customer) => {
    if (!customer?.roomId) {
      return null;
    }

    if (typeof customer.roomId === "object") {
      return customer.roomId._id || null;
    }

    return customer.roomId;
  };

  // =====================================================
  // ROOM CAPACITY
  // =====================================================

  const getRoomCapacity = (customer) => {
    const room = customer?.roomId;

    if (!room || typeof room !== "object") {
      return null;
    }

    const capacity = Number(room.capacity);

    if (!Number.isFinite(capacity) || capacity <= 0) {
      return null;
    }

    return capacity;
  };

  // =====================================================
  // HOUSING STATUS
  // =====================================================

  const getHousingStatus = (customer, customers) => {
    const roomId = getRoomId(customer);

    if (!roomId) {
      return {
        hasHousing: false,
        label: "بلا سكن",
      };
    }

    const capacity = getRoomCapacity(customer);

    if (!capacity) {
      return {
        hasHousing: true,
        label: "سكن",
      };
    }

    const sameRoomCustomers = customers.filter(
      (item) => String(getRoomId(item)) === String(roomId),
    );

    const position = sameRoomCustomers.findIndex(
      (item) => String(item._id) === String(customer._id),
    );

    if (position === -1) {
      return {
        hasHousing: true,
        label: "سكن",
      };
    }

    if (position < capacity) {
      return {
        hasHousing: true,
        label: "سكن",
      };
    }

    return {
      hasHousing: false,
      label: "بلا سكن",
    };
  };

  // =====================================================
  // OPEN PAYMENT
  // =====================================================

  const openPayment = (account) => {
    if (!canCreatePayments) {
      return;
    }

    setSelectedAccount(account);
    setPaymentOpen(true);
  };

  // =====================================================
  // CLOSE PAYMENT
  // =====================================================

  const closePayment = () => {
    setPaymentOpen(false);
    setSelectedAccount(null);
  };

  // =====================================================
  // PAYMENT SAVED
  // =====================================================

  const handlePaymentSaved = async () => {
    closePayment();

    await load();

    if (setRefresh) {
      setRefresh((prev) => !prev);
    }
  };

  // =====================================================
  // LOAD RECEIPTS / PAYMENTS
  // =====================================================

  const loadReceipts = async (accountId) => {
    if (!accountId) {
      setSelectedReceipts([]);
      return;
    }

    try {
      const res = await api.get(`/payments/account/${accountId}`);

      const payments = Array.isArray(res.data?.payments)
        ? res.data.payments
        : [];

      // Newest payment/receipt first
      const sortedPayments = [...payments].sort((a, b) => {
        const dateA = new Date(a?.createdAt || a?.paymentDate || 0).getTime();

        const dateB = new Date(b?.createdAt || b?.paymentDate || 0).getTime();

        return dateB - dateA;
      });

      setSelectedReceipts(sortedPayments);
    } catch (error) {
      console.error("LOAD ACCOUNT PAYMENTS ERROR:", error);

      setSelectedReceipts([]);

      throw error;
    }
  };

  // =====================================================
  // OPEN RECEIPTS
  // =====================================================

  const openReceipts = async (account) => {
    if (!canReadReceipts) {
      return;
    }

    try {
      setSelectedReceiptAccount(account);

      await loadReceipts(account._id);

      setReceiptsOpen(true);
    } catch (error) {
      setSelectedReceiptAccount(null);

      alert("Impossible de charger les reçus.");
    }
  };

  // =====================================================
  // CLOSE RECEIPTS
  // =====================================================

  const closeReceipts = () => {
    setReceiptsOpen(false);
    setSelectedReceipts([]);
    setSelectedReceiptAccount(null);
    setDeletingPayment(null);
  };

  // =====================================================
  // OPEN RECEIPT PDF
  // =====================================================

  const openPdf = async (receiptId) => {
    if (!receiptId) {
      return;
    }

    try {
      const response = await api.get(`/receipts/${receiptId}/pdf`, {
        responseType: "blob",
      });

      const blob = new Blob([response.data], {
        type: "application/pdf",
      });

      const url = window.URL.createObjectURL(blob);

      window.open(url, "_blank", "noopener,noreferrer");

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
  // DELETE PAYMENT
  // =====================================================

  const deletePayment = async (payment) => {
    const paymentId = payment?._id;

    if (!paymentId || deletingPayment) {
      return;
    }

    if (!canDeletePayments) {
      return;
    }

    const confirmed = await Swal.fire({
      icon: "warning",
      title: "حذف الوصول؟",
      text: "سيتم حذف الدفعة والوصل المرتبط بها. هذه العملية نهائية ولا يمكن التراجع عنها.",
      showCancelButton: true,
      confirmButtonText: "حذف",
      cancelButtonText: "إلغاء",
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
      reverseButtons: true,
    });

    if (!confirmed.isConfirmed) {
      return;
    }

    try {
      setDeletingPayment(paymentId);

      await api.delete(`/payments/${paymentId}`);

      await Swal.fire({
        icon: "success",
        title: "تم حذف الدفعة",
        timer: 1300,
        showConfirmButton: false,
      });

      // Reload the current receipts/payments list
      if (selectedReceiptAccount?._id) {
        await loadReceipts(selectedReceiptAccount._id);
      } else {
        setSelectedReceipts((prev) =>
          prev.filter((item) => String(item?._id) !== String(paymentId)),
        );
      }

      // Refresh account totals / remaining amount
      await load();

      if (setRefresh) {
        setRefresh((prev) => !prev);
      }
    } catch (error) {
      console.error("DELETE PAYMENT ERROR:", error);

      await Swal.fire({
        icon: "error",
        title: "خطأ",
        text: error.response?.data?.message || "تعذر حذف الدفعة.",
        confirmButtonText: "حسنا",
        confirmButtonColor: "#0f172a",
      });
    } finally {
      setDeletingPayment(null);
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

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <>
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-right text-sm">
          {/* =================================================
              HEADER
          ================================================= */}

          <thead className="border-b border-gray-200 bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-semibold text-gray-600">المسؤول</th>

              <th className="px-4 py-3 font-semibold text-gray-600">النوع</th>

              <th className="px-4 py-3 font-semibold text-gray-600">الهاتف</th>

              <th className="px-4 py-3 font-semibold text-gray-600">العميل</th>

              <th className="px-4 py-3 font-semibold text-gray-600">السعر</th>

              <th className="px-4 py-3 font-semibold text-gray-600">المدفوع</th>

              <th className="px-4 py-3 font-semibold text-gray-600">المتبقي</th>

              <th className="px-4 py-3 font-semibold text-gray-600">الحالة</th>

              <th className="px-4 py-3 font-semibold text-gray-600">إجراءات</th>
            </tr>
          </thead>

          {/* =================================================
              BODY
          ================================================= */}

          <tbody>
            {accounts.map((account) => {
              const customers = Array.isArray(account.customers)
                ? account.customers
                : [];

              const notes = getNotes(account);

              const totalAgreedPrice = Number(
                account.totalAgreedPrice ?? account.agreedPrice ?? 0,
              );

              const totalPaid = Number(account.totalPaid || 0);

              const backendRemaining = Number(account.remaining);

              const remaining = Number.isFinite(backendRemaining)
                ? backendRemaining
                : totalAgreedPrice - totalPaid;

              const isFullyPaid = remaining === 0;

              const isOverpaid = remaining < 0;

              const isExpanded = Boolean(expandedAccounts[account._id]);

              return (
                <Fragment key={account._id}>
                  {/* =================================================
                      ACCOUNT ROW
                  ================================================= */}

                  <tr className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-4 py-3 align-top font-medium text-gray-800">
                      <button
                        type="button"
                        onClick={() => toggleAccount(account._id)}
                        className="flex items-start gap-2 text-right"
                      >
                        <span
                          className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs transition-transform ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                        >
                          ▼
                        </span>

                        <span className="flex flex-col items-start">
                          <span>{getResponsibleName(account)}</span>

                          {notes.length > 0 && (
                            <ul className="mt-1 list-disc pr-4 text-xs font-normal text-gray-500">
                              {notes.map((note, index) => (
                                <li key={`${account._id}-note-${index}`}>
                                  {note}
                                </li>
                              ))}
                            </ul>
                          )}
                        </span>
                      </button>
                    </td>

                    <td className="px-4 py-3">
                      <span className="rounded-md bg-gray-100 px-2 py-1 text-xs">
                        {account.type === "family" ? "عائلة" : "فرد"}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-gray-700">
                      {account.phone || "—"}
                    </td>

                    <td className="px-4 py-3 align-top">
                      <div className="flex flex-col gap-1">
                        <span className="font-medium text-gray-800">
                          {getSourceName(account)}
                        </span>

                        <span className="text-xs text-gray-500">
                          {getSourcePhone(account)}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      {formatAmount(totalAgreedPrice)}
                    </td>

                    <td className="px-4 py-3 font-medium">
                      {formatAmount(totalPaid)}
                    </td>

                    <td className="px-4 py-3 font-medium">
                      {formatAmount(remaining)}
                    </td>

                    <td className="px-4 py-3">
                      {isOverpaid ? (
                        <span className="rounded-md bg-blue-100 px-2 py-1 text-xs text-blue-700">
                          لنا مستحقات
                        </span>
                      ) : isFullyPaid ? (
                        <span className="rounded-md bg-green-100 px-2 py-1 text-xs text-green-700">
                          مدفوع بالكامل
                        </span>
                      ) : (
                        <span className="rounded-md bg-orange-100 px-2 py-1 text-xs text-orange-700">
                          غير مكتمل
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        {/* ADD PAYMENT */}

                        {canCreatePayments && remaining > 0 && (
                          <button
                            type="button"
                            onClick={() => openPayment(account)}
                            className="rounded-md bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800"
                          >
                            + إضافة دفعة
                          </button>
                        )}

                        {/* RECEIPTS */}

                        {canReadReceipts && (
                          <button
                            type="button"
                            onClick={() => openReceipts(account)}
                            className="rounded-md border border-blue-200 px-3 py-1.5 text-xs text-blue-600 hover:bg-blue-50"
                          >
                            الوصولات
                          </button>
                        )}

                        {/* DELETE ACCOUNT */}

                        {canDeleteAccounts && customers.length === 0 && (
                          <button
                            type="button"
                            onClick={() => remove(account._id)}
                            className="rounded-md border border-red-200 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                          >
                            حذف
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>

                  {/* =================================================
                      ACCOUNT MEMBERS
                  ================================================= */}

                  {isExpanded && (
                    <tr>
                      <td
                        colSpan={9}
                        className="border-b border-gray-200 bg-gray-50 px-6 py-4"
                      >
                        <div className="rounded-xl border border-gray-200 bg-white">
                          <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
                            <div>
                              <h3 className="font-semibold text-gray-800">
                                أعضاء الحساب
                              </h3>

                              <p className="mt-1 text-xs text-gray-500">
                                {customers.length} عضو
                              </p>
                            </div>
                          </div>

                          {customers.length === 0 ? (
                            <div className="p-6 text-center text-sm text-gray-500">
                              لا يوجد أعضاء في هذا الحساب
                            </div>
                          ) : (
                            <div className="overflow-x-auto">
                              <table className="w-full text-right text-xs">
                                <thead className="bg-gray-50">
                                  <tr>
                                    <th className="px-4 py-3 font-semibold text-gray-500">
                                      #
                                    </th>

                                    <th className="px-4 py-3 font-semibold text-gray-500">
                                      الاسم
                                    </th>

                                    <th className="px-4 py-3 font-semibold text-gray-500">
                                      البرنامج
                                    </th>

                                    <th className="px-4 py-3 font-semibold text-gray-500">
                                      سعر البرنامج
                                    </th>

                                    <th className="px-4 py-3 font-semibold text-gray-500">
                                      السعر المتفق
                                    </th>

                                    <th className="px-4 py-3 font-semibold text-gray-500">
                                      المتطلبات
                                    </th>
                                  </tr>
                                </thead>

                                <tbody>
                                  {customers.map((customer, index) => {
                                    const passport = customer.passportId;

                                    const visa = customer.visaId;

                                    const ticket = customer.ticketId;

                                    const housing = getHousingStatus(
                                      customer,
                                      customers,
                                    );

                                    const isResponsible =
                                      String(
                                        account.responsibleCustomerId?._id,
                                      ) === String(customer._id);

                                    return (
                                      <tr
                                        key={customer._id}
                                        className="border-t border-gray-100 hover:bg-gray-50"
                                      >
                                        <td className="px-4 py-3 text-gray-400">
                                          {index + 1}
                                        </td>

                                        <td className="px-4 py-3 font-medium text-gray-800">
                                          {getCustomerName(customer)}

                                          {isResponsible && (
                                            <span className="mr-2 rounded bg-blue-50 px-2 py-0.5 text-[10px] text-blue-600">
                                              المسؤول
                                            </span>
                                          )}
                                        </td>

                                        <td className="px-4 py-3 text-gray-700">
                                          {getProgramName(customer)}
                                        </td>

                                        <td className="px-4 py-3">
                                          {formatAmount(customer.programPrice)}
                                        </td>

                                        <td className="px-4 py-3 font-medium">
                                          {formatAmount(customer.agreedPrice)}
                                        </td>

                                        <td className="px-4 py-3">
                                          <div className="flex flex-wrap gap-1.5">
                                            {customer.visaRequired && (
                                              <span
                                                className={`rounded px-2 py-1 text-[10px] ${
                                                  visa
                                                    ? "bg-green-100 text-green-700"
                                                    : "bg-orange-100 text-orange-700"
                                                }`}
                                              >
                                                تأشيرة
                                              </span>
                                            )}

                                            {customer.ticketRequired && (
                                              <span
                                                className={`rounded px-2 py-1 text-[10px] ${
                                                  ticket
                                                    ? "bg-green-100 text-green-700"
                                                    : "bg-orange-100 text-orange-700"
                                                }`}
                                              >
                                                تذكرة
                                              </span>
                                            )}

                                            <span
                                              className={`rounded px-2 py-1 text-[10px] ${
                                                housing.hasHousing
                                                  ? "bg-green-100 text-green-700"
                                                  : "bg-red-100 text-red-700"
                                              }`}
                                            >
                                              {housing.label}
                                            </span>
                                          </div>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>

                                <tfoot>
                                  <tr className="border-t bg-gray-50 font-semibold">
                                    <td colSpan={3} className="px-4 py-3">
                                      المجموع
                                    </td>

                                    <td className="px-4 py-3">
                                      {formatAmount(
                                        customers.reduce(
                                          (total, customer) =>
                                            total +
                                            (Number(customer.programPrice) ||
                                              0),
                                          0,
                                        ),
                                      )}
                                    </td>

                                    <td className="px-4 py-3">
                                      {formatAmount(
                                        customers.reduce(
                                          (total, customer) =>
                                            total +
                                            (Number(customer.agreedPrice) || 0),
                                          0,
                                        ),
                                      )}
                                    </td>

                                    <td />
                                  </tr>
                                </tfoot>
                              </table>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* =====================================================
          PAYMENT MODAL
      ===================================================== */}

      {paymentOpen && selectedAccount && (
        <PaymentModal
          account={selectedAccount}
          onClose={closePayment}
          onSaved={handlePaymentSaved}
        />
      )}

      {/* =====================================================
          RECEIPTS MODAL
      ===================================================== */}

      {receiptsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            {/* HEADER */}

            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold">الوصولات</h2>

              <button
                type="button"
                onClick={closeReceipts}
                className="text-xl text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>

            {/* CONTENT */}

            <div className="max-h-[70vh] overflow-y-auto p-6">
              {selectedReceipts.length === 0 ? (
                <div className="py-8 text-center text-sm text-gray-500">
                  لا توجد وصولات
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedReceipts.map((payment) => {
                    // receiptId is ONLY used for opening the PDF
                    const receiptId =
                      typeof payment.receiptId === "object"
                        ? payment.receiptId?._id
                        : payment.receiptId;

                    const receiptNumber =
                      typeof payment.receiptId === "object"
                        ? payment.receiptId?.receiptNumber
                        : null;

                    // payment._id is used for DELETE
                    const paymentId = payment._id;

                    const isDeleting = deletingPayment === paymentId;

                    return (
                      <div
                        key={paymentId}
                        className="flex items-center justify-between rounded-lg border p-4"
                      >
                        <div>
                          <div className="font-medium">
                            {receiptNumber || "Reçu"}
                          </div>

                          <div className="mt-1 text-sm text-gray-500">
                            {formatAmount(payment.amount)}
                            {" • "}
                            {payment.method}
                          </div>

                          <div className="text-xs text-gray-400">
                            {payment.paymentDate
                              ? new Date(
                                  payment.paymentDate,
                                ).toLocaleDateString("fr-FR")
                              : ""}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {/* VIEW PDF */}

                          {receiptId && (
                            <button
                              type="button"
                              onClick={() => openPdf(receiptId)}
                              disabled={isDeleting}
                              className="rounded-lg bg-black px-4 py-2 text-xs font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Voir PDF
                            </button>
                          )}

                          {/* DELETE PAYMENT */}

                          {canDeletePayments && (
                            <button
                              type="button"
                              onClick={() => deletePayment(payment)}
                              disabled={isDeleting || Boolean(deletingPayment)}
                              title="Supprimer"
                              aria-label="Supprimer"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {isDeleting ? (
                                <span className="text-xs">...</span>
                              ) : (
                                "🗑"
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
