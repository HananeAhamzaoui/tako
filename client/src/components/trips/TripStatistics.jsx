// import { useEffect, useState } from "react";
// import { Plus, Trash2, ArrowLeft } from "lucide-react";

// const initialForm = {
//   name: "",
//   startDate: "",
//   endDate: "",
//   bookedSeats: "",
//   airline: "",
//   route: ["", ""],
//   notes: "",
// };

// const formatDateTimeLocal = (date) => {
//   if (!date) {
//     return "";
//   }

//   const value = new Date(date);

//   if (Number.isNaN(value.getTime())) {
//     return "";
//   }

//   const pad = (number) => String(number).padStart(2, "0");

//   return `${value.getFullYear()}-${pad(
//     value.getMonth() + 1,
//   )}-${pad(value.getDate())}T${pad(
//     value.getHours(),
//   )}:${pad(value.getMinutes())}`;
// };

// export default function TripModal({
//   isOpen,
//   onClose,
//   onSubmit,
//   trip = null,
//   isSaving = false,
// }) {z
//   const [form, setForm] = useState(initialForm);
//   const [routeError, setRouteError] = useState("");

//   // =====================================================
//   // LOAD FORM
//   // =====================================================

//   useEffect(() => {
//     if (!isOpen) {
//       return;
//     }

//     if (trip) {
//       const existingRoute = Array.isArray(trip.route)
//         ? trip.route.map((airport) => String(airport || ""))
//         : [];

//       setForm({
//         name: trip.name || "",

//         startDate: formatDateTimeLocal(trip.startDate),

//         endDate: formatDateTimeLocal(trip.endDate),

//         bookedSeats:
//           trip.bookedSeats !== undefined && trip.bookedSeats !== null
//             ? String(trip.bookedSeats)
//             : "",

//         airline: trip.airline || "",

//         route: existingRoute.length >= 2 ? existingRoute : ["", ""],

//         notes: trip.notes || "",
//       });

//       setRouteError("");
//     } else {
//       setForm({
//         ...initialForm,
//         route: ["", ""],
//       });

//       setRouteError("");
//     }
//   }, [isOpen, trip]);

//   // =====================================================
//   // CHANGE INPUT
//   // =====================================================

//   const handleChange = (e) => {
//     const { name, value } = e.target;

//     setForm((previous) => ({
//       ...previous,
//       [name]: value,
//     }));
//   };

//   // =====================================================
//   // ROUTE
//   // =====================================================

//   const handleRouteChange = (index, value) => {
//     setForm((previous) => {
//       const route = [...previous.route];

//       route[index] = value.toUpperCase();

//       return {
//         ...previous,
//         route,
//       };
//     });

//     setRouteError("");
//   };

//   const handleAddStop = () => {
//     setForm((previous) => ({
//       ...previous,
//       route: [...previous.route, ""],
//     }));

//     setRouteError("");
//   };

//   const handleRemoveStop = (index) => {
//     setForm((previous) => {
//       if (previous.route.length <= 2) {
//         return previous;
//       }

//       return {
//         ...previous,
//         route: previous.route.filter((_, routeIndex) => routeIndex !== index),
//       };
//     });

//     setRouteError("");
//   };

//   // =====================================================
//   // SUBMIT
//   // =====================================================

//   const handleSubmit = async (e) => {
//     e.preventDefault();

//     const route = form.route
//       .map((airport) =>
//         String(airport || "")
//           .trim()
//           .toUpperCase(),
//       )
//       .filter(Boolean);

//     if (route.length < 2) {
//       setRouteError("يجب إضافة مطارين على الأقل لمسار الرحلة.");
//       return;
//     }

//     const data = {
//       name: form.name || undefined,

//       startDate: form.startDate ? new Date(form.startDate) : undefined,

//       endDate: form.endDate ? new Date(form.endDate) : undefined,

//       bookedSeats: form.bookedSeats === "" ? 0 : Number(form.bookedSeats),

//       airline: form.airline ? form.airline.trim() : undefined,

//       route,

//       notes: form.notes || "",
//     };

//     await onSubmit(data);
//   };

//   // =====================================================
//   // DON'T SHOW
//   // =====================================================

//   if (!isOpen) {
//     return null;
//   }

//   // =====================================================
//   // MODAL
//   // =====================================================

//   return (
//     <div
//       dir="rtl"
//       className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
//     >
//       <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
//         {/* HEADER */}

//         <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
//           <div>
//             <h2 className="text-xl font-semibold text-gray-800">
//               {trip ? "تعديل الرحلة" : "إضافة رحلة"}
//             </h2>

//             <p className="mt-1 text-sm text-gray-500">
//               {trip ? "تحديث معلومات الرحلة" : "إنشاء رحلة جديدة"}
//             </p>
//           </div>

//           <button
//             type="button"
//             onClick={onClose}
//             disabled={isSaving}
//             className="flex h-9 w-9 items-center justify-center rounded-lg text-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
//           >
//             ×
//           </button>
//         </div>

//         {/* FORM */}

//         <form onSubmit={handleSubmit}>
//           <div className="space-y-6 p-6">
//             {/* NAME */}

//             <div>
//               <label className="mb-2 block text-sm font-medium text-gray-700">
//                 اسم الرحلة
//               </label>

//               <input
//                 type="text"
//                 name="name"
//                 value={form.name}
//                 onChange={handleChange}
//                 placeholder="مثال: رحلة الصيف"
//                 className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
//               />
//             </div>

//             {/* DATES */}

//             <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
//               <div>
//                 <label className="mb-2 block text-sm font-medium text-gray-700">
//                   تاريخ ووقت الانطلاق
//                 </label>

//                 <input
//                   type="datetime-local"
//                   name="startDate"
//                   value={form.startDate}
//                   onChange={handleChange}
//                   className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
//                 />

//                 <p className="mt-1 text-xs text-gray-400">
//                   اليوم / الشهر / السنة + الوقت
//                 </p>
//               </div>

//               <div>
//                 <label className="mb-2 block text-sm font-medium text-gray-700">
//                   تاريخ ووقت العودة
//                 </label>

//                 <input
//                   type="datetime-local"
//                   name="endDate"
//                   value={form.endDate}
//                   onChange={handleChange}
//                   className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
//                 />

//                 <p className="mt-1 text-xs text-gray-400">
//                   اليوم / الشهر / السنة + الوقت
//                 </p>
//               </div>
//             </div>

//             {/* AIRLINE + SEATS */}

//             <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
//               <div>
//                 <label className="mb-2 block text-sm font-medium text-gray-700">
//                   شركة الطيران
//                 </label>

//                 <input
//                   type="text"
//                   name="airline"
//                   value={form.airline}
//                   onChange={handleChange}
//                   placeholder="مثال: TK أو Flynas"
//                   className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
//                 />

//                 <p className="mt-1 text-xs text-gray-400">
//                   يمكنك إدخال أي شركة طيران
//                 </p>
//               </div>

//               <div>
//                 <label className="mb-2 block text-sm font-medium text-gray-700">
//                   المقاعد المحجوزة
//                 </label>

//                 <input
//                   type="number"
//                   min="0"
//                   name="bookedSeats"
//                   value={form.bookedSeats}
//                   onChange={handleChange}
//                   placeholder="0"
//                   className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
//                 />
//               </div>
//             </div>

//             {/* ROUTE */}

//             <div>
//               <div className="mb-3 flex items-center justify-between gap-3">
//                 <div>
//                   <label className="block text-sm font-medium text-gray-700">
//                     مسار الرحلة
//                   </label>

//                   <p className="mt-1 text-xs text-gray-400">
//                     أضف المطارات بالترتيب. يمكنك إضافة أي عدد من المحطات.
//                   </p>
//                 </div>

//                 <button
//                   type="button"
//                   onClick={handleAddStop}
//                   disabled={isSaving}
//                   className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D4A017]/30 bg-[#D4A017]/5 px-3 py-2 text-xs font-medium text-[#A77B00] transition hover:bg-[#D4A017]/10 disabled:opacity-50"
//                 >
//                   <Plus size={15} />
//                   إضافة محطة
//                 </button>
//               </div>

//               <div className="space-y-3">
//                 {form.route.map((airport, index) => (
//                   <div key={index} className="flex items-center gap-2">
//                     <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xs font-semibold text-gray-500">
//                       {index + 1}
//                     </div>

//                     <input
//                       type="text"
//                       value={airport}
//                       onChange={(e) => handleRouteChange(index, e.target.value)}
//                       placeholder={
//                         index === 0
//                           ? "مثال: CMN"
//                           : index === form.route.length - 1
//                             ? "مثال: JED"
//                             : "مثال: IST"
//                       }
//                       disabled={isSaving}
//                       className="min-w-0 flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm uppercase outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
//                     />

//                     {form.route.length > 2 && (
//                       <button
//                         type="button"
//                         onClick={() => handleRemoveStop(index)}
//                         disabled={isSaving}
//                         className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-gray-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
//                         title="حذف المحطة"
//                       >
//                         <Trash2 size={17} />
//                       </button>
//                     )}
//                   </div>
//                 ))}
//               </div>

//               {routeError && (
//                 <p className="mt-2 text-xs font-medium text-red-500">
//                   {routeError}
//                 </p>
//               )}

//               {/* ROUTE PREVIEW */}

//               <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
//                 <p className="mb-2 text-[11px] font-medium text-gray-400">
//                   معاينة المسار
//                 </p>

//                 <div dir="ltr" className="flex flex-wrap items-center gap-2">
//                   {form.route.map((airport, index) => (
//                     <div key={index} className="flex items-center gap-2">
//                       <span className="rounded-lg bg-white px-3 py-2 text-sm font-bold text-gray-700 shadow-sm">
//                         {airport.trim().toUpperCase() || "—"}
//                       </span>

//                       {index < form.route.length - 1 && (
//                         <ArrowLeft
//                           size={16}
//                           className="shrink-0 text-gray-300"
//                         />
//                       )}
//                     </div>
//                   ))}
//                 </div>
//               </div>
//             </div>

//             {/* NOTES */}

//             <div>
//               <label className="mb-2 block text-sm font-medium text-gray-700">
//                 ملاحظات
//               </label>

//               <textarea
//                 name="notes"
//                 value={form.notes}
//                 onChange={handleChange}
//                 rows={4}
//                 placeholder="أضف ملاحظة..."
//                 className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
//               />
//             </div>
//           </div>

//           {/* FOOTER */}

//           <div className="flex justify-start gap-3 border-t border-gray-100 px-6 py-4">
//             <button
//               type="button"
//               onClick={onClose}
//               disabled={isSaving}
//               className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
//             >
//               إلغاء
//             </button>

//             <button
//               type="submit"
//               disabled={isSaving}
//               className="rounded-xl bg-[#D4A017] px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
//             >
//               {isSaving
//                 ? "جاري الحفظ..."
//                 : trip
//                   ? "حفظ التغييرات"
//                   : "إضافة الرحلة"}
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// }
