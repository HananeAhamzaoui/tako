import {
  Fragment,
  useEffect,
  useState,
} from "react";

import {
  swalConfirm,
  swalSuccess,
  swalError,
  swalWarning,
} from "../../utils/swal";

import * as XLSX from "xlsx";
import { FileSpreadsheet } from "lucide-react";

import {
  ChevronDown,
  ChevronUp,
  CreditCard,
  FileText,
  Home,
  Pencil,
  Receipt,
  Trash2,
  User,
  Users,
  Wallet,
  CheckCircle2,
  AlertCircle,
  BadgeCheck,
  Ticket,
  X,
  Eye,
} from "lucide-react";

import api from "../../api";
import { formatDate } from "../../utils/date";
import PaymentModal from "./PaymentModal";

export default function AccountTable({
  tripId,
  refresh,
  setRefresh,
  onEdit,
}) {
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
      typeof item === "string"
        ? item === key
        : item?.key === key,
    );

  const canCreatePayments =
    hasPermission("payments.create");

  const canUpdatePayments =
    hasPermission("payments.update");

  const canReadReceipts =
    hasPermission("receipts.read");

  const canDeletePayments =
    hasPermission("payments.delete");

  const canDeleteAccounts =
    hasPermission("accounts.delete");

  const canUpdateAccounts =
    hasPermission("accounts.update");

  // =====================================================
  // STATE
  // =====================================================

  const [accounts, setAccounts] = useState([]);

  const [paymentOpen, setPaymentOpen] = useState(false);

  const [selectedAccount, setSelectedAccount] =
    useState(null);

  const [selectedPayment, setSelectedPayment] =
    useState(null);

  const [receiptsOpen, setReceiptsOpen] =
    useState(false);

  const [selectedReceipts, setSelectedReceipts] =
    useState([]);

  const [selectedReceiptAccount, setSelectedReceiptAccount] =
    useState(null);

  const [deletingPayment, setDeletingPayment] =
    useState(null);

  const [expandedAccounts, setExpandedAccounts] =
    useState({});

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
      const res = await api.get(
        `/accounts?tripId=${tripId}`,
      );

      setAccounts(
        Array.isArray(res.data)
          ? res.data
          : [],
      );
    } catch (error) {
      setAccounts([]);

      await swalError(
        "تعذر تحميل الحسابات",
        error.response?.data?.message ||
        "حدث خطأ أثناء تحميل حسابات الرحلة."
      );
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

    const confirmed = await swalConfirm(
      "حذف الحساب؟",
      "هل أنت متأكد من حذف هذا الحساب؟"
    );

    if (!confirmed.isConfirmed) {
      return;
    }

    try {
      await api.delete(`/accounts/${id}`);

      await swalSuccess("تم حذف الحساب");

      await load();

      if (setRefresh) {
        setRefresh((prev) => !prev);
      }
    } catch (error) {
      await swalError(
        "خطأ",
        error.response?.data?.message ||
        "حدث خطأ أثناء حذف الحساب."
      );
    }
  };

  // =====================================================
  // RESPONSIBLE NAME
  // =====================================================

  const getResponsibleName = (account) => {
    const customer = account?.responsibleCustomerId;

    if (!customer || typeof customer !== "object") {
      return "لا يوجد مسؤول";
    }

    const firstName = customer.arFirstName || "";
    const lastName = customer.arLastName || "";

    const name = `${firstName} ${lastName}`.trim();

    return name || "لا يوجد مسؤول";
  };

  // =====================================================
  // CUSTOMER NAME
  // =====================================================

  const getCustomerName = (customer) => {
    if (!customer) {
      return "غير محدد";
    }

    const firstName = customer.arFirstName || "";
    const lastName = customer.arLastName || "";

    return (
      `${firstName} ${lastName}`.trim() ||
      "غير محدد"
    );
  };

  // =====================================================
  // PROGRAM NAME
  // =====================================================

  const getProgramName = (customer) => {
    if (!customer?.programId) {
      return "غير محدد";
    }

    if (
      typeof customer.programId === "object"
    ) {
      return (
        customer.programId.name ||
        customer.programId.title ||
        "غير محدد"
      );
    }

    return "غير محدد";
  };

  // =====================================================
  // FORMAT MONEY
  // =====================================================

  const formatAmount = (amount) => {
    return (
      <span dir="ltr" className="whitespace-nowrap">
        {new Intl.NumberFormat("fr-FR", {
          maximumFractionDigits: 2,
        }).format(Number(amount) || 0)}{" "}
        DH
      </span>
    );
  };

  // =====================================================
  // NOTES
  // =====================================================

  const getNotes = (account) => {
    if (Array.isArray(account?.note)) {
      return account.note.filter(
        (note) =>
          typeof note === "string" &&
          note.trim(),
      );
    }

    if (
      typeof account?.note === "string" &&
      account.note.trim()
    ) {
      return [account.note.trim()];
    }

    return [];
  };

  // =====================================================
  // HOUSING / REQUIREMENTS
  // =====================================================

  const getRequirementStatus = (customer) => {
    return {
      visa:
        customer?.visaRequired === true,

      ticket:
        customer?.ticketRequired === true,

      housing:
        customer?.needsHousing === true,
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
    setSelectedPayment(null);
    setPaymentOpen(true);
  };

  // =====================================================
  // OPEN EDIT PAYMENT
  // =====================================================

  const openEditPayment = (payment) => {
    if (!canUpdatePayments || !selectedReceiptAccount) {
      return;
    }

    setSelectedAccount(selectedReceiptAccount);
    setSelectedPayment(payment);
    setPaymentOpen(true);
  };

  // =====================================================
  // CLOSE PAYMENT
  // =====================================================

  const closePayment = () => {
    setPaymentOpen(false);
    setSelectedAccount(null);
    setSelectedPayment(null);
  };

  // =====================================================
  // PAYMENT SAVED
  // =====================================================

  const handlePaymentSaved = async () => {
    closePayment();

    await load();

    if (selectedReceiptAccount?._id && receiptsOpen) {
      await loadReceipts(selectedReceiptAccount._id);
    }

    if (setRefresh) {
      setRefresh((prev) => !prev);
    }
  };

  // =====================================================
  // LOAD RECEIPTS
  // =====================================================

  const loadReceipts = async (accountId) => {
    if (!accountId) {
      setSelectedReceipts([]);
      return;
    }

    try {
      const res = await api.get(
        `/payments/account/${accountId}`,
      );

      const payments = Array.isArray(
        res.data?.payments,
      )
        ? res.data.payments
        : [];

      const sortedPayments = [
        ...payments,
      ].sort((a, b) => {
        const dateA = new Date(
          a?.createdAt ||
          a?.paymentDate ||
          0,
        ).getTime();

        const dateB = new Date(
          b?.createdAt ||
          b?.paymentDate ||
          0,
        ).getTime();

        return dateB - dateA;
      });

      setSelectedReceipts(
        sortedPayments,
      );
    } catch (error) {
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

      await swalError(
        "تعذر تحميل الوصولات",
        error.response?.data?.message ||
        "حدث خطأ أثناء تحميل وصولات الحساب."
      );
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
      const response = await api.get(
        `/receipts/${receiptId}/pdf`,
        {
          responseType: "blob",
        },
      );

      const blob = new Blob(
        [response.data],
        {
          type: "application/pdf",
        },
      );

      const url =
        window.URL.createObjectURL(blob);

      window.open(
        url,
        "_blank",
        "noopener,noreferrer",
      );

      setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 10000);
    } catch (error) {
      await swalError(
        "تعذر فتح الوصل",
        error.response?.data?.message ||
        "تعذر فتح وصل PDF."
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

    const confirmed = await swalConfirm(
      "حذف الدفعة؟",
      "سيتم حذف الدفعة والوصل المرتبط بها. هذه العملية نهائية ولا يمكن التراجع عنها."
    );

    if (!confirmed.isConfirmed) {
      return;
    }

    try {
      setDeletingPayment(paymentId);

      await api.delete(
        `/payments/${paymentId}`,
      );

      await swalSuccess("تم حذف الدفعة");

      if (selectedReceiptAccount?._id) {
        await loadReceipts(
          selectedReceiptAccount._id,
        );
      } else {
        setSelectedReceipts((prev) =>
          prev.filter(
            (item) =>
              String(item?._id) !==
              String(paymentId),
          ),
        );
      }

      await load();

      if (setRefresh) {
        setRefresh((prev) => !prev);
      }
    } catch (error) {
      await swalError(
        "خطأ",
        error.response?.data?.message ||
        "تعذر حذف الدفعة."
      );
    } finally {
      setDeletingPayment(null);
    }
  };

  // =====================================================
  // EXPORT ACCOUNTS TO EXCEL
  // =====================================================

  const exportAccountsToExcel = () => {
    if (!accounts.length) {
      return;
    }

    const rows = accounts.map((account) => {
      const totalAgreedPrice = Number(
        account.totalAgreedPrice ??
        account.agreedPrice ??
        0
      );

      const totalPaid = Number(account.totalPaid || 0);

      const backendRemaining = Number(account.remaining);

      const remaining = Number.isFinite(backendRemaining)
        ? backendRemaining
        : totalAgreedPrice - totalPaid;

      const notes = getNotes(account);

      return {
        "المسؤول": getResponsibleName(account),
        "النوع": account.type === "family" ? "عائلة" : "فرد",
        "الهاتف": account.phone || "",
        "عدد الأعضاء": Array.isArray(account.customers)
          ? account.customers.length
          : 0,
        "الأعضاء": Array.isArray(account.customers)
          ? account.customers
            .map(getCustomerName)
            .join("، ")
          : "",
        "السعر الإجمالي (DH)": totalAgreedPrice,
        "المدفوع (DH)": totalPaid,
        "المتبقي (DH)": remaining,
        "الحالة": remaining < 0
          ? "لنا مستحقات"
          : remaining === 0
            ? "مكتمل"
            : "غير مكتمل",
        "الملاحظات": notes.join(" | "),
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);

    worksheet["!cols"] = [
      { wch: 25 },
      { wch: 12 },
      { wch: 18 },
      { wch: 14 },
      { wch: 40 },
      { wch: 20 },
      { wch: 18 },
      { wch: 18 },
      { wch: 18 },
      { wch: 40 },
    ];

    worksheet["!views"] = [{ rightToLeft: true }];

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "حسابات الرحلة"
    );

    XLSX.writeFile(workbook, "حسابات_الرحلة.xlsx");
  };

  // =====================================================
  // EMPTY
  // =====================================================

  if (accounts.length === 0) {
    return (
      <div
        dir="rtl"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="h-1.5 bg-[#D17146]" />

        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#2E72A8]/10 text-[#2E72A8]">
            <Wallet
              size={30}
              strokeWidth={1.8}
            />
          </div>

          <h3 className="text-base font-bold text-slate-700">
            لا توجد حسابات
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            لا توجد حسابات مرتبطة بهذه الرحلة حاليا.
          </p>
        </div>
      </div>
    );
  }

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <>
      <div
        dir="rtl"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        {/* ================================================= */}
        {/* TABLE TOP BAR */}
        {/* ================================================= */}

        <div className="border-b border-slate-200 bg-white px-4 py-4 sm:px-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E72A8]/10 text-[#2E72A8]">
                <Wallet size={20} />
              </div>

              <div>
                <h2 className="text-base font-bold text-slate-800">
                  حسابات الرحلة
                </h2>

                <p className="text-xs text-slate-500">
                  {accounts.length}{" "}
                  {accounts.length === 1
                    ? "حساب"
                    : "حسابات"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl bg-[#D17146]/10 px-3 py-2">
                <Users size={16} className="text-[#D17146]" />

                <span className="text-xs font-semibold text-[#A9542F]">
                  إدارة الحسابات والمدفوعات
                </span>
              </div>

              <button
                type="button"
                onClick={exportAccountsToExcel}
                disabled={!accounts.length}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#217346] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#185C37] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FileSpreadsheet size={16} />
                تصدير Excel
              </button>
            </div>
          </div>
        </div>

        {/* ================================================= */}
        {/* TABLE */}
        {/* ================================================= */}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-right text-xs">

            {/* HEADER */}

            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-4 py-4 font-bold text-slate-600">
                  المسؤول
                </th>

                <th className="px-4 py-4 font-bold text-slate-600">
                  النوع
                </th>

                <th className="px-4 py-4 font-bold text-slate-600">
                  الهاتف
                </th>

                <th className="px-4 py-4 font-bold text-slate-600">
                  السعر
                </th>

                <th className="px-4 py-4 font-bold text-slate-600">
                  المدفوع
                </th>

                <th className="px-4 py-4 font-bold text-slate-600">
                  المتبقي
                </th>

                <th className="px-4 py-4 font-bold text-slate-600">
                  الحالة
                </th>

                <th className="px-4 py-4 font-bold text-slate-600">
                  إجراءات
                </th>
              </tr>
            </thead>

            {/* BODY */}

            <tbody>
              {accounts.map((account) => {
                const customers =
                  Array.isArray(account.customers)
                    ? account.customers
                    : [];

                const notes =
                  getNotes(account);

                const totalAgreedPrice =
                  Number(
                    account.totalAgreedPrice ??
                    account.agreedPrice ??
                    0,
                  );

                const totalPaid = Number(
                  account.totalPaid || 0,
                );

                const backendRemaining =
                  Number(account.remaining);

                const remaining =
                  Number.isFinite(
                    backendRemaining,
                  )
                    ? backendRemaining
                    : totalAgreedPrice -
                    totalPaid;

                const isFullyPaid =
                  remaining === 0;

                const isOverpaid =
                  remaining < 0;

                const isExpanded =
                  Boolean(
                    expandedAccounts[
                    account._id
                    ],
                  );

                return (
                  <Fragment
                    key={account._id}
                  >
                    {/* ACCOUNT ROW */}

                    <tr
                      className={`border-b border-slate-100 transition ${isExpanded
                        ? "bg-[#2E72A8]/[0.035]"
                        : "bg-white hover:bg-slate-50"
                        }`}
                    >
                      {/* RESPONSIBLE */}

                      <td className="px-4 py-4 align-top">
                        <button
                          type="button"
                          onClick={() =>
                            toggleAccount(
                              account._id,
                            )
                          }
                          className="group flex w-full items-start gap-3 text-right"
                        >
                          <span
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${isExpanded
                              ? "bg-[#2E72A8] text-white"
                              : "bg-[#2E72A8]/10 text-[#2E72A8] group-hover:bg-[#2E72A8]/20"
                              }`}
                          >
                            {isExpanded ? (
                              <ChevronUp
                                size={16}
                              />
                            ) : (
                              <ChevronDown
                                size={16}
                              />
                            )}
                          </span>

                          <span className="min-w-0">
                            <span className="flex items-center gap-2">
                              <span className="font-bold text-slate-800">
                                {getResponsibleName(
                                  account,
                                )}
                              </span>

                              {customers.length >
                                0 && (
                                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                                    {customers.length}
                                  </span>
                                )}
                            </span>

                            {notes.length >
                              0 && (
                                <span className="mt-1.5 block max-w-[230px] text-xs leading-5 text-slate-500">
                                  {notes
                                    .slice(
                                      0,
                                      2,
                                    )
                                    .map(
                                      (
                                        note,
                                        index,
                                      ) => (
                                        <span
                                          key={`${account._id}-note-${index}`}
                                          className="block truncate"
                                        >
                                          • {note}
                                        </span>
                                      ),
                                    )}

                                  {notes.length >
                                    2 && (
                                      <span className="text-[#2E72A8]">
                                        +
                                        {notes.length -
                                          2}{" "}
                                        ملاحظات أخرى
                                      </span>
                                    )}
                                </span>
                              )}
                          </span>
                        </button>
                      </td>

                      {/* TYPE */}

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${account.type ===
                            "family"
                            ? "bg-[#D17146]/10 text-[#A9542F]"
                            : "bg-[#2E72A8]/10 text-[#2E72A8]"
                            }`}
                        >
                          {account.type ===
                            "family" ? (
                            <Users size={13} />
                          ) : (
                            <User size={13} />
                          )}

                          {account.type ===
                            "family"
                            ? "عائلة"
                            : "فرد"}
                        </span>
                      </td>

                      {/* PHONE */}

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2 text-slate-600">
                          <span dir="ltr">
                            {account.phone ||
                              "—"}
                          </span>
                        </div>
                      </td>

                      {/* PRICE */}

                      <td className="px-4 py-4">
                        <div className="rounded-xl bg-slate-50 px-3 py-2">
                          <div className="mt-0.5 whitespace-nowrap font-bold text-slate-800">
                            {formatAmount(
                              totalAgreedPrice,
                            )}
                          </div>
                        </div>
                      </td>

                      {/* PAID */}

                      <td className="px-4 py-4">
                        <div className="rounded-xl bg-green-50 px-3 py-2">
                          <div className="mt-0.5 whitespace-nowrap font-bold text-green-700">
                            {formatAmount(
                              totalPaid,
                            )}
                          </div>
                        </div>
                      </td>

                      {/* REMAINING */}

                      <td className="px-4 py-4">
                        <div
                          className={`rounded-xl px-3 py-2 ${isOverpaid
                            ? "bg-[#2E72A8]/10"
                            : isFullyPaid
                              ? "bg-green-50"
                              : "bg-[#D17146]/10"
                            }`}
                        >
                          <div
                            className={`mt-0.5 whitespace-nowrap font-bold ${isOverpaid
                              ? "text-[#2E72A8]"
                              : isFullyPaid
                                ? "text-green-700"
                                : "text-[#A9542F]"
                              }`}
                          >
                            {formatAmount(
                              remaining,
                            )}
                          </div>
                        </div>
                      </td>

                      {/* STATUS */}

                      <td className="px-4 py-4">
                        {isOverpaid ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2E72A8]/10 px-3 py-1.5 text-xs font-bold text-[#2E72A8]">
                            <BadgeCheck
                              size={14}
                            />
                            لنا مستحقات
                          </span>
                        ) : isFullyPaid ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1.5 text-xs font-bold text-green-700">
                            <CheckCircle2
                              size={14}
                            />
                            مكتمل
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D17146]/10 px-3 py-1.5 text-xs font-bold text-[#A9542F]">
                            <AlertCircle
                              size={14}
                            />
                            غير مكتمل
                          </span>
                        )}
                      </td>

                      {/* ACTIONS */}

                      <td className="px-4 py-4">
                        <div className="flex flex-nowrap items-center gap-1.5">

                          {/* ADD PAYMENT */}

                          {canCreatePayments && remaining > 0 && (
                            <button
                              type="button"
                              onClick={() => openPayment(account)}
                              className="inline-flex items-center gap-1 rounded-md bg-[#2E72A8] px-2 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#255f8e]"
                            >
                              <CreditCard size={13} />
                              <span>إضافة دفعة</span>
                            </button>
                          )}

                          {/* RECEIPTS */}

                          {canReadReceipts && (
                            <button
                              type="button"
                              onClick={() => openReceipts(account)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#D17146]/30 bg-[#D17146]/5 px-2 py-1.5 text-[11px] font-semibold text-[#A9542F] transition hover:bg-[#D17146]/10"
                            >
                              <Receipt size={13} />
                              <span>الوصولات</span>
                            </button>
                          )}

                          {/* EDIT ACCOUNT */}

                          {canUpdateAccounts && (
                            <button
                              type="button"
                              onClick={() => onEdit?.(account)}
                              title="تعديل الحساب"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-[#2E72A8]/30 hover:bg-[#2E72A8]/5 hover:text-[#2E72A8]"
                            >
                              <Pencil size={13} />
                              <span>تعديل</span>
                            </button>
                          )}

                          {/* DELETE ACCOUNT */}

                          {canDeleteAccounts && (
                            <button
                              type="button"
                              onClick={() => remove(account._id)}
                              title="حذف الحساب"
                              className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-red-600 transition hover:bg-red-50"
                            >
                              <Trash2 size={13} />
                              <span>حذف</span>
                            </button>
                          )}

                        </div>
                      </td>
                    </tr>

                    {/* ACCOUNT MEMBERS */}

                    {isExpanded && (
                      <tr>
                        <td
                          colSpan={8}
                          className="border-b border-slate-200 bg-slate-50 p-4 sm:p-5"
                        >
                          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                            {/* MEMBERS HEADER */}

                            <div className="border-b border-slate-200 bg-gradient-to-l from-[#2E72A8]/10 to-white px-5 py-4">
                              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E72A8] text-white">
                                    <Users
                                      size={20}
                                    />
                                  </div>

                                  <div>
                                    <h3 className="font-bold text-slate-800">
                                      أعضاء الحساب
                                    </h3>

                                    <p className="mt-0.5 text-xs text-slate-500">
                                      تفاصيل الأعضاء والأسعار والمتطلبات
                                    </p>
                                  </div>
                                </div>

                                <div className="rounded-full bg-[#D17146]/10 px-3 py-1.5 text-xs font-bold text-[#A9542F]">
                                  {customers.length}{" "}
                                  عضو
                                </div>
                              </div>
                            </div>

                            {customers.length ===
                              0 ? (
                              <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                                <Users
                                  size={28}
                                  className="mb-3 text-slate-300"
                                />

                                <p className="text-sm font-semibold text-slate-500">
                                  لا يوجد أعضاء في هذا الحساب
                                </p>
                              </div>
                            ) : (
                              <div className="overflow-x-auto">
                                <table className="w-full min-w-[900px] text-right text-xs">

                                  {/* MEMBERS HEADER */}

                                  <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50">
                                      <th className="px-4 py-3 font-bold text-slate-500">
                                        #
                                      </th>

                                      <th className="px-4 py-3 font-bold text-slate-500">
                                        الاسم
                                      </th>

                                      <th className="px-4 py-3 font-bold text-slate-500">
                                        البرنامج
                                      </th>

                                      <th className="px-4 py-3 font-bold text-slate-500">
                                        سعر البرنامج
                                      </th>

                                      <th className="px-4 py-3 font-bold text-slate-500">
                                        السعر المتفق
                                      </th>

                                      <th className="px-4 py-3 font-bold text-slate-500">
                                        المتطلبات
                                      </th>
                                    </tr>
                                  </thead>

                                  {/* MEMBERS BODY */}

                                  <tbody>
                                    {customers.map(
                                      (
                                        customer,
                                        index,
                                      ) => {
                                        const requirements =
                                          getRequirementStatus(
                                            customer,
                                          );

                                        const isResponsible =
                                          String(
                                            account
                                              .responsibleCustomerId
                                              ?._id,
                                          ) ===
                                          String(
                                            customer._id,
                                          );

                                        return (
                                          <tr
                                            key={
                                              customer._id
                                            }
                                            className="border-b border-slate-100 transition last:border-b-0 hover:bg-slate-50"
                                          >
                                            {/* NUMBER */}

                                            <td className="px-4 py-4">
                                              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-[11px] font-bold text-slate-500">
                                                {index +
                                                  1}
                                              </span>
                                            </td>

                                            {/* NAME */}

                                            <td className="px-4 py-4">
                                              <div className="flex items-center gap-2">
                                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2E72A8]/10 text-[#2E72A8]">
                                                  <User
                                                    size={15}
                                                  />
                                                </div>

                                                <div>
                                                  <div className="font-bold text-slate-800">
                                                    {getCustomerName(
                                                      customer,
                                                    )}
                                                  </div>

                                                  {isResponsible && (
                                                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#D17146]/10 px-2 py-0.5 text-[10px] font-bold text-[#A9542F]">
                                                      <BadgeCheck
                                                        size={
                                                          10
                                                        }
                                                      />
                                                      المسؤول
                                                    </span>
                                                  )}
                                                </div>
                                              </div>
                                            </td>

                                            {/* PROGRAM */}

                                            <td className="px-4 py-4">
                                              <div className="flex items-center gap-2 text-slate-700">
                                                <FileText
                                                  size={
                                                    14
                                                  }
                                                  className="text-[#2E72A8]"
                                                />

                                                <span>
                                                  {getProgramName(
                                                    customer,
                                                  )}
                                                </span>
                                              </div>
                                            </td>

                                            {/* PROGRAM PRICE */}

                                            <td className="px-4 py-4">
                                              <span className="font-semibold text-slate-600">
                                                {formatAmount(
                                                  customer.programPrice,
                                                )}
                                              </span>
                                            </td>

                                            {/* AGREED PRICE */}

                                            <td className="px-4 py-4">
                                              <span className="rounded-lg bg-[#D17146]/10 px-3 py-1.5 font-bold text-[#A9542F]">
                                                {formatAmount(
                                                  customer.agreedPrice,
                                                )}
                                              </span>
                                            </td>

                                            {/* REQUIREMENTS */}

                                            <td className="px-4 py-4">
                                              <div className="flex flex-wrap gap-1.5">

                                                {/* VISA */}

                                                <span
                                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${requirements.visa
                                                    ? "bg-green-100 text-green-700"
                                                    : "bg-red-50 text-red-600"
                                                    }`}
                                                >
                                                  <BadgeCheck
                                                    size={
                                                      11
                                                    }
                                                  />

                                                  {requirements.visa
                                                    ? "تأشيرة"
                                                    : "بلا تأشيرة"}
                                                </span>

                                                {/* TICKET */}

                                                <span
                                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${requirements.ticket
                                                    ? "bg-green-100 text-green-700"
                                                    : "bg-red-50 text-red-600"
                                                    }`}
                                                >
                                                  <Ticket
                                                    size={
                                                      11
                                                    }
                                                  />

                                                  {requirements.ticket
                                                    ? "تذكرة"
                                                    : "بلا تذكرة"}
                                                </span>

                                                {/* HOUSING */}

                                                <span
                                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${requirements.housing
                                                    ? "bg-green-100 text-green-700"
                                                    : "bg-red-50 text-red-600"
                                                    }`}
                                                >
                                                  <Home
                                                    size={
                                                      11
                                                    }
                                                  />

                                                  {requirements.housing
                                                    ? "سكن"
                                                    : "بلا سكن"}
                                                </span>
                                              </div>
                                            </td>
                                          </tr>
                                        );
                                      },
                                    )}
                                  </tbody>

                                  {/* TOTALS */}

                                  <tfoot>
                                    <tr className="border-t-2 border-[#2E72A8]/10 bg-slate-50 font-bold">
                                      <td
                                        colSpan={3}
                                        className="px-4 py-4 text-slate-700"
                                      >
                                        مجموع الأعضاء
                                      </td>

                                      <td className="px-4 py-4 text-slate-700">
                                        {formatAmount(
                                          customers.reduce(
                                            (
                                              total,
                                              customer,
                                            ) =>
                                              total +
                                              (Number(
                                                customer.programPrice,
                                              ) ||
                                                0),
                                            0,
                                          ),
                                        )}
                                      </td>

                                      <td className="px-4 py-4 text-[#A9542F]">
                                        {formatAmount(
                                          customers.reduce(
                                            (
                                              total,
                                              customer,
                                            ) =>
                                              total +
                                              (Number(
                                                customer.agreedPrice,
                                              ) ||
                                                0),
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
      </div>

      {/* =====================================================
            PAYMENT MODAL
        ===================================================== */}

      {paymentOpen &&
        selectedAccount && (
          <PaymentModal
            account={selectedAccount}
            payment={selectedPayment}
            onClose={closePayment}
            onSaved={handlePaymentSaved}
          />
        )}

      {/* =====================================================
            RECEIPTS MODAL
        ===================================================== */}

      {receiptsOpen && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5"
        >
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

            {/* MODAL HEADER */}

            <div className="shrink-0 border-b border-slate-200 bg-white">
              <div className="h-1.5 bg-[#2E72A8]" />

              <div className="flex items-center justify-between px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D17146]/10 text-[#D17146]">
                    <Receipt size={21} />
                  </div>

                  <div>
                    <h2 className="text-lg font-bold text-slate-800">
                      الوصولات
                    </h2>

                    {selectedReceiptAccount && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        {getResponsibleName(
                          selectedReceiptAccount,
                        )}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeReceipts}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={19} />
                </button>
              </div>
            </div>

            {/* MODAL BODY */}

            <div className="min-h-0 overflow-y-auto bg-slate-50 p-4 sm:p-5">
              {selectedReceipts.length ===
                0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <Receipt size={27} />
                  </div>

                  <h3 className="font-bold text-slate-700">
                    لا توجد وصولات
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    لا توجد دفعات مسجلة لهذا الحساب.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedReceipts.map(
                    (payment, index) => {
                      const receiptId =
                        typeof payment.receiptId ===
                          "object"
                          ? payment.receiptId?._id
                          : payment.receiptId;

                      const receiptNumber =
                        typeof payment.receiptId ===
                          "object"
                          ? payment.receiptId
                            ?.receiptNumber
                          : null;

                      const paymentId =
                        payment._id;

                      const isDeleting =
                        deletingPayment ===
                        paymentId;

                      return (
                        <div
                          key={paymentId}
                          className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                        >
                          <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">

                            {/* PAYMENT INFO */}

                            <div className="flex items-start gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2E72A8]/10 text-[#2E72A8]">
                                <Receipt
                                  size={18}
                                />
                              </div>

                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-slate-800">
                                    {receiptNumber ||
                                      `وصل ${index + 1}`}
                                  </span>

                                  <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-bold text-green-600">
                                    دفعة
                                  </span>
                                </div>

                                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                                  <span className="font-bold text-[#A9542F]">
                                    {formatAmount(
                                      payment.amount,
                                    )}
                                  </span>

                                  <span>
                                    •
                                  </span>

                                  <span>
                                    {payment.method ||
                                      "—"}
                                  </span>

                                  {payment.paymentDate && (
                                    <>
                                      <span>•</span>

                                      <span>
                                        {formatDate(payment.paymentDate)}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* ACTIONS */}

                            <div className="flex items-center gap-2 sm:shrink-0">
                              {receiptId && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    openPdf(
                                      receiptId,
                                    )
                                  }
                                  disabled={
                                    isDeleting
                                  }
                                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#2E72A8] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#255f8e] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
                                >
                                  <Eye
                                    size={14}
                                  />
                                  عرض PDF
                                </button>
                              )}

                              {/* EDIT PAYMENT */}

                              {canUpdatePayments && (
                                <button
                                  type="button"
                                  onClick={() => openEditPayment(payment)}
                                  disabled={
                                    isDeleting ||
                                    Boolean(deletingPayment)
                                  }
                                  title="تعديل الدفعة"
                                  aria-label="تعديل الدفعة"
                                  className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#2E72A8]/25 bg-[#2E72A8]/5 px-3 text-xs font-bold text-[#2E72A8] transition hover:bg-[#2E72A8]/10 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <Pencil size={15} />
                                  <span>تعديل</span>
                                </button>
                              )}

                              {/* DELETE PAYMENT */}

                              {canDeletePayments && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    deletePayment(
                                      payment,
                                    )
                                  }
                                  disabled={
                                    isDeleting ||
                                    Boolean(
                                      deletingPayment,
                                    )
                                  }
                                  title="حذف الدفعة"
                                  aria-label="حذف الدفعة"
                                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-white text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {isDeleting ? (
                                    <span className="text-xs font-bold">
                                      ...
                                    </span>
                                  ) : (
                                    <Trash2
                                      size={16}
                                    />
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    },
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}