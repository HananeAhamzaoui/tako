// import { useEffect, useMemo, useState } from "react";

// import {
//   AlertCircle,
//   Banknote,
//   CalendarDays,
//   CreditCard,
//   FileText,
//   Loader2,
//   Pencil,
//   Plus,
//   ReceiptText,
//   RefreshCw,
//   Trash2,
//   Wallet,
//   X,
// } from "lucide-react";

// import {
//   swalConfirm,
//   swalSuccess,
//   swalError,
//   swalInfo,
// } from "../../utils/swal";

// import { formatDate } from "../../utils/date";

// import api from "../../api";

// import PaymentModal from "./PaymentModal";

// // =====================================================
// // HELPERS
// // =====================================================

// const formatMoney = (value) => {
//   return new Intl.NumberFormat("fr-FR", {
//     minimumFractionDigits: 2,
//     maximumFractionDigits: 2,
//   }).format(Number(value || 0));
// };

// const getPaymentMethodLabel = (method) => {
//   const labels = {
//     cheque: "Chèque",
//     virement: "Virement",
//     versement: "Versement",
//     espece: "Espèces",
//     cash: "Espèces",
//   };

//   return labels[method] || method || "—";
// };

// const getPaymentMethodClass = (method) => {
//   switch (method) {
//     case "cheque":
//       return "bg-purple-50 text-purple-700 ring-purple-200";

//     case "virement":
//       return "bg-blue-50 text-blue-700 ring-blue-200";

//     case "versement":
//       return "bg-cyan-50 text-cyan-700 ring-cyan-200";

//     case "espece":
//     case "cash":
//       return "bg-emerald-50 text-emerald-700 ring-emerald-200";

//     default:
//       return "bg-slate-100 text-slate-600 ring-slate-200";
//   }
// };

// const getReceiptId = (payment) => {
//   if (!payment?.receiptId) return null;

//   if (typeof payment.receiptId === "string") {
//     return payment.receiptId;
//   }

//   return payment.receiptId?._id || null;
// };

// const getTotalAgreedPrice = (account) =>
//   Number(
//     account?.totalAgreedPrice ??
//     account?.agreedPrice ??
//     account?.totalPrice ??
//     0,
//   );

// // =====================================================
// // PERMISSIONS
// // =====================================================

// const getPermissions = () => {
//   try {
//     const user = JSON.parse(localStorage.getItem("user") || "null");

//     if (Array.isArray(user?.permissions)) {
//       return user.permissions;
//     }

//     if (Array.isArray(user?.role?.permissions)) {
//       return user.role.permissions;
//     }

//     return [];
//   } catch {
//     return [];
//   }
// };

// const hasPermission = (permissions, key) =>
//   permissions.some((item) =>
//     typeof item === "string" ? item === key : item?.key === key,
//   );

// // =====================================================
// // COMPONENT
// // =====================================================

// export default function PaymentList({ account }) {
//   const permissions = getPermissions();

//   const canCreatePayments = hasPermission(permissions, "payments.create");

//   const canUpdatePayments = hasPermission(permissions, "payments.update");

//   const canDeletePayments = hasPermission(permissions, "payments.delete");

//   const canReadReceipts = hasPermission(permissions, "receipts.read");

//   const [payments, setPayments] = useState([]);

//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");

//   const [showModal, setShowModal] = useState(false);
//   const [editingPayment, setEditingPayment] = useState(null);

//   const [receiptLoading, setReceiptLoading] = useState(null);

//   // =====================================================
//   // LOAD
//   // =====================================================

//   const loadPayments = async () => {
//     if (!account?._id) {
//       setPayments([]);
//       setLoading(false);
//       return;
//     }

//     try {
//       setLoading(true);
//       setError("");

//       const response = await api.get(`/payments/account/${account._id}`);

//       const data = Array.isArray(response.data)
//         ? response.data
//         : Array.isArray(response.data?.payments)
//           ? response.data.payments
//           : [];

//       setPayments(data);
//     } catch (err) {
//       setPayments([]);

//       const message =
//         err?.response?.data?.message ||
//         "تعذر تحميل الدفعات.";

//       setError(message);

//       await swalError("تعذر تحميل الدفعات", message);
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     loadPayments();
//   }, [account?._id]);

//   // =====================================================
//   // TOTALS
//   // =====================================================

//   const totalPaid = useMemo(() => {
//     return payments.reduce(
//       (sum, payment) => sum + Number(payment?.amount || 0),
//       0,
//     );
//   }, [payments]);

//   const totalAgreed = getTotalAgreedPrice(account);

//   const remaining = totalAgreed - totalPaid;

//   // =====================================================
//   // DELETE
//   // =====================================================

//   const deletePayment = async (payment) => {
//     if (!payment?._id || !canDeletePayments) return;

//     const result = await swalConfirm(
//       "حذف الدفعة؟",
//       "لا يمكن التراجع عن هذه العملية.",
//     );

//     if (!result.isConfirmed) return;

//     try {
//       await api.delete(`/payments/${payment._id}`);

//       await swalSuccess("تم حذف الدفعة");

//       await loadPayments();
//     } catch (err) {
//       await swalError(
//         "تعذر حذف الدفعة",
//         err?.response?.data?.message ||
//         "تعذر حذف الدفعة.",
//       );
//     }
//   };

//   // =====================================================
//   // OPEN CREATE
//   // =====================================================

//   const openCreate = () => {
//     if (!canCreatePayments) return;

//     setEditingPayment(null);
//     setShowModal(true);
//   };

//   // =====================================================
//   // OPEN EDIT
//   // =====================================================

//   const openEdit = (payment) => {
//     if (!canUpdatePayments) return;

//     setEditingPayment(payment);
//     setShowModal(true);
//   };

//   // =====================================================
//   // CLOSE
//   // =====================================================

//   const closeModal = () => {
//     setShowModal(false);
//     setEditingPayment(null);
//   };

//   // =====================================================
//   // SAVED
//   // =====================================================

//   const handleSaved = async () => {
//     closeModal();
//     await loadPayments();
//   };

//   // =====================================================
//   // OPEN RECEIPT
//   // =====================================================

//   const openReceipt = async (payment) => {
//     if (!canReadReceipts) return;

//     const receiptId = getReceiptId(payment);

//     if (!receiptId) {
//       await swalInfo(
//         "لا يوجد وصل",
//         "هذا الدفع لا يحتوي على وصل بعد.",
//       );

//       return;
//     }

//     try {
//       setReceiptLoading(payment._id);

//       const response = await api.get(`/receipts/${receiptId}/pdf`, {
//         responseType: "blob",
//       });

//       const blob = new Blob([response.data], {
//         type: "application/pdf",
//       });

//       const url = URL.createObjectURL(blob);

//       window.open(url, "_blank", "noopener,noreferrer");

//       setTimeout(() => {
//         URL.revokeObjectURL(url);
//       }, 60000);
//     } catch (err) {
//       await swalError(
//         "تعذر فتح الوصل",
//         err?.response?.data?.message ||
//         "تعذر فتح الوصل.",
//       );
//     } finally {
//       setReceiptLoading(null);
//     }
//   };

//   // =====================================================
//   // LOADING
//   // =====================================================

//   if (loading) {
//     return (
//       <div className="rounded-2xl border border-slate-200 bg-white p-10">
//         <div className="flex flex-col items-center justify-center">
//           <Loader2 size={25} className="animate-spin text-slate-400" />

//           <p className="mt-3 text-sm text-slate-500">
//             Chargement des paiements...
//           </p>
//         </div>
//       </div>
//     );
//   }

//   // =====================================================
//   // RETURN
//   // =====================================================

//   return (
//     <>
//       <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
//         {/* =====================================================
//             HEADER
//         ===================================================== */}

//         <div className="border-b border-slate-100 p-4 sm:p-5">
//           <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
//             <div className="flex items-center gap-3">
//               <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
//                 <CreditCard size={19} />
//               </div>

//               <div>
//                 <h2 className="text-sm font-bold text-slate-900">
//                   Paiements
//                 </h2>

//                 <p className="mt-0.5 text-xs text-slate-400">
//                   {payments.length} paiement(s)
//                 </p>
//               </div>
//             </div>

//             {canCreatePayments && (
//               <button
//                 type="button"
//                 onClick={openCreate}
//                 className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-800"
//               >
//                 <Plus size={17} />
//                 Nouveau paiement
//               </button>
//             )}
//           </div>

//           {/* =====================================================
//               SUMMARY
//           ===================================================== */}

//           <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
//             <PaymentSummary
//               icon={<Wallet size={16} />}
//               label="Montant prévu"
//               value={`${formatMoney(totalAgreed)} DH`}
//             />

//             <PaymentSummary
//               icon={<Banknote size={16} />}
//               label="Total payé"
//               value={`${formatMoney(totalPaid)} DH`}
//             />

//             <PaymentSummary
//               icon={<FileText size={16} />}
//               label={remaining < 0 ? "Surplus" : "Reste"}
//               value={`${formatMoney(Math.abs(remaining))} DH`}
//               warning={remaining > 0.005}
//             />
//           </div>
//         </div>

//         {/* =====================================================
//             ERROR
//         ===================================================== */}

//         {error && (
//           <div className="border-b border-red-100 bg-red-50/60 px-5 py-3">
//             <div className="flex items-center gap-2 text-sm text-red-600">
//               <AlertCircle size={16} />
//               {error}

//               <button
//                 type="button"
//                 onClick={loadPayments}
//                 className="mr-auto inline-flex items-center gap-1.5 font-semibold underline"
//               >
//                 <RefreshCw size={13} />
//                 Réessayer
//               </button>
//             </div>
//           </div>
//         )}

//         {/* =====================================================
//             EMPTY
//         ===================================================== */}

//         {payments.length === 0 ? (
//           <div className="px-6 py-14 text-center">
//             <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
//               <CreditCard size={25} />
//             </div>

//             <h3 className="mt-4 text-sm font-bold text-slate-800">
//               Aucun paiement
//             </h3>

//             <p className="mt-2 text-sm text-slate-500">
//               Aucun paiement n'est enregistré pour ce compte.
//             </p>
//           </div>
//         ) : (
//           <div className="overflow-x-auto">
//             <table className="w-full min-w-[900px]">
//               <thead>
//                 <tr className="bg-slate-50 text-left">
//                   <th className="px-5 py-3 text-xs font-bold text-slate-400">
//                     Date
//                   </th>

//                   <th className="px-5 py-3 text-xs font-bold text-slate-400">
//                     Mode
//                   </th>

//                   <th className="px-5 py-3 text-xs font-bold text-slate-400">
//                     Banque
//                   </th>

//                   <th className="px-5 py-3 text-xs font-bold text-slate-400">
//                     Référence
//                   </th>

//                   <th className="px-5 py-3 text-xs font-bold text-slate-400">
//                     Montant
//                   </th>

//                   <th className="px-5 py-3 text-xs font-bold text-slate-400">
//                     Actions
//                   </th>
//                 </tr>
//               </thead>

//               <tbody className="divide-y divide-slate-100">
//                 {payments.map((payment) => {
//                   const receiptId = getReceiptId(payment);

//                   return (
//                     <tr
//                       key={payment._id}
//                       className="transition hover:bg-slate-50/60"
//                     >
//                       <td className="px-5 py-4">
//                         <div className="flex items-center gap-2 text-sm text-slate-600">
//                           <CalendarDays
//                             size={14}
//                             className="text-slate-400"
//                           />

//                           {formatDate(payment.paymentDate) || "—"}
//                         </div>
//                       </td>

//                       <td className="px-5 py-4">
//                         <span
//                           className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${getPaymentMethodClass(
//                             payment.method,
//                           )}`}
//                         >
//                           {getPaymentMethodLabel(payment.method)}
//                         </span>
//                       </td>

//                       <td className="px-5 py-4 text-sm text-slate-600">
//                         {payment.bank || "—"}
//                       </td>

//                       <td className="px-5 py-4">
//                         <span className="text-sm text-slate-600">
//                           {payment.reference ||
//                             payment.chequeNumber ||
//                             "—"}
//                         </span>
//                       </td>

//                       <td className="px-5 py-4">
//                         <span className="text-sm font-bold text-slate-900">
//                           {formatMoney(payment.amount)} DH
//                         </span>
//                       </td>

//                       <td className="px-5 py-4">
//                         <div className="flex items-center gap-1.5">
//                           {canReadReceipts && (
//                             <SmallAction
//                               title={
//                                 receiptId
//                                   ? "Voir le reçu"
//                                   : "Aucun reçu"
//                               }
//                               icon={
//                                 receiptLoading === payment._id ? (
//                                   <Loader2
//                                     size={14}
//                                     className="animate-spin"
//                                   />
//                                 ) : (
//                                   <ReceiptText size={14} />
//                                 )
//                               }
//                               onClick={() => openReceipt(payment)}
//                               disabled={
//                                 !receiptId ||
//                                 receiptLoading === payment._id
//                               }
//                             />
//                           )}

//                           {canUpdatePayments && (
//                             <SmallAction
//                               title="Modifier"
//                               icon={<Pencil size={14} />}
//                               onClick={() => openEdit(payment)}
//                             />
//                           )}

//                           {canDeletePayments && (
//                             <SmallAction
//                               title="Supprimer"
//                               icon={<Trash2 size={14} />}
//                               danger
//                               onClick={() => deletePayment(payment)}
//                             />
//                           )}
//                         </div>
//                       </td>
//                     </tr>
//                   );
//                 })}
//               </tbody>
//             </table>
//           </div>
//         )}
//       </div>

//       {/* =====================================================
//           MODAL
//       ===================================================== */}

//       {showModal && (
//         <PaymentModal
//           account={account}
//           payment={editingPayment}
//           onClose={closeModal}
//           onSaved={handleSaved}
//         />
//       )}
//     </>
//   );
// }

// // =====================================================
// // SUMMARY
// // =====================================================

// function PaymentSummary({ icon, label, value, warning = false }) {
//   return (
//     <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
//       <div className="flex items-center gap-2 text-slate-400">
//         {icon}

//         <span className="text-[11px] font-medium">{label}</span>
//       </div>

//       <p
//         className={`mt-2 text-sm font-bold ${warning ? "text-rose-600" : "text-slate-800"
//           }`}
//       >
//         {value}
//       </p>
//     </div>
//   );
// }

// // =====================================================
// // SMALL ACTION
// // =====================================================

// function SmallAction({
//   title,
//   icon,
//   onClick,
//   danger = false,
//   disabled = false,
// }) {
//   return (
//     <button
//       type="button"
//       title={title}
//       aria-label={title}
//       onClick={onClick}
//       disabled={disabled}
//       className={`
//         flex h-8 w-8 items-center justify-center rounded-lg border
//         transition disabled:cursor-not-allowed disabled:opacity-40
//         ${danger
//           ? "border-red-100 bg-white text-red-500 hover:bg-red-50"
//           : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800"
//         }
//       `}
//     >
//       {icon}
//     </button>
//   );
// }