// import { useMemo, useState } from "react";

// import {
//   Plus,
//   Pencil,
//   Trash2,
//   Users,
//   Loader2,
//   X,
//   Check,
//   AlertTriangle,
// } from "lucide-react";

// import Swal from "sweetalert2";

// import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

// import api from "../../api";

// // =====================================================
// // COMPONENT
// // =====================================================

// export default function TripSourceAllocations({
//   tripId,
//   totalSeats = 0,
//   canCreate = false,
//   canUpdate = false,
//   canDelete = false,
// }) {
//   const queryClient = useQueryClient();

//   // =====================================================
//   // STATE
//   // =====================================================

//   const [showModal, setShowModal] = useState(false);

//   const [editingAllocation, setEditingAllocation] = useState(null);

//   const [sourceId, setSourceId] = useState("");

//   const [seats, setSeats] = useState("");

//   // =====================================================
//   // GET SOURCES
//   // =====================================================

//   const { data: sources = [], isLoading: sourcesLoading } = useQuery({
//     queryKey: ["sources"],

//     queryFn: async () => {
//       const response = await api.get("/sources");

//       if (Array.isArray(response.data)) {
//         return response.data;
//       }

//       return response.data?.sources || response.data?.data || [];
//     },
//   });

//   // =====================================================
//   // GET ALLOCATIONS
//   // =====================================================

//   const { data: allocationData, isLoading: allocationsLoading } = useQuery({
//     queryKey: ["trip-source-allocations", tripId],

//     queryFn: async () => {
//       const response = await api.get(`/trip-source-allocations/trip/${tripId}`);

//       return response.data;
//     },

//     enabled: !!tripId,
//   });

//   // =====================================================
//   // GET STATISTICS
//   // =====================================================

//   const { data: statistics, isLoading: statisticsLoading } = useQuery({
//     queryKey: ["trip-source-allocations-statistics", tripId],

//     queryFn: async () => {
//       const response = await api.get(
//         `/trip-source-allocations/trip/${tripId}/statistics`,
//       );

//       return response.data;
//     },

//     enabled: !!tripId,
//   });

//   // =====================================================
//   // NORMALIZE ALLOCATIONS
//   // =====================================================

//   const allocations = useMemo(() => {
//     if (Array.isArray(allocationData)) {
//       return allocationData;
//     }

//     if (Array.isArray(allocationData?.allocations)) {
//       return allocationData.allocations;
//     }

//     if (Array.isArray(statistics?.allocations)) {
//       return statistics.allocations;
//     }

//     return [];
//   }, [allocationData, statistics]);

//   // =====================================================
//   // TOTAL RESERVED
//   // =====================================================

//   const sourceReserved = Number(
//     statistics?.sourceReserved ??
//       allocations.reduce(
//         (sum, allocation) => sum + Number(allocation?.seats || 0),
//         0,
//       ),
//   );

//   // =====================================================
//   // CUSTOMER COUNT
//   // =====================================================

//   const customerCount = Number(statistics?.customerCount || 0);

//   // =====================================================
//   // FREE SEATS
//   // =====================================================

//   const freeSeats = Math.max(
//     Number(totalSeats) - customerCount - sourceReserved,
//     0,
//   );

//   // =====================================================
//   // SOURCE NAME
//   // =====================================================

//   const getSourceName = (allocation) => {
//     return (
//       allocation?.sourceId?.name || allocation?.source?.name || "عميل غير معروف"
//     );
//   };

//   // =====================================================
//   // OPEN CREATE MODAL
//   // =====================================================

//   const openCreateModal = () => {
//     setEditingAllocation(null);
//     setSourceId("");
//     setSeats("");
//     setShowModal(true);
//   };

//   // =====================================================
//   // OPEN EDIT MODAL
//   // =====================================================

//   const openEditModal = (allocation) => {
//     setEditingAllocation(allocation);

//     const currentSourceId =
//       allocation?.sourceId?._id ||
//       allocation?.sourceId ||
//       allocation?.source?._id ||
//       allocation?.source ||
//       "";

//     setSourceId(currentSourceId);

//     setSeats(Number(allocation?.seats || 0));

//     setShowModal(true);
//   };

//   // =====================================================
//   // CLOSE MODAL
//   // =====================================================

//   const closeModal = () => {
//     if (saving) return;

//     setShowModal(false);
//     setEditingAllocation(null);
//     setSourceId("");
//     setSeats("");
//   };

//   // =====================================================
//   // INVALIDATE QUERIES
//   // =====================================================

//   const refreshAllocations = async () => {
//     await Promise.all([
//       queryClient.invalidateQueries({
//         queryKey: ["trip-source-allocations", tripId],
//       }),

//       queryClient.invalidateQueries({
//         queryKey: ["trip-source-allocations-statistics", tripId],
//       }),

//       queryClient.invalidateQueries({
//         queryKey: ["trip-source-allocations-statistics"],
//       }),

//       queryClient.invalidateQueries({
//         queryKey: ["trips"],
//       }),
//     ]);
//   };

//   // =====================================================
//   // CREATE
//   // =====================================================

//   const createMutation = useMutation({
//     mutationFn: async (payload) => {
//       const response = await api.post("/trip-source-allocations", payload);

//       return response.data;
//     },

//     onSuccess: async () => {
//       await refreshAllocations();

//       setShowModal(false);
//       setEditingAllocation(null);
//       setSourceId("");
//       setSeats("");

//       await Swal.fire({
//         icon: "success",
//         title: "تم الحفظ",
//         text: "تم حجز المقاعد للعميل بنجاح.",
//         confirmButtonText: "حسناً",
//       });
//     },

//     onError: (error) => {
//       Swal.fire({
//         icon: "error",
//         title: "حدث خطأ",
//         text: error?.response?.data?.message || "تعذر حجز المقاعد.",
//         confirmButtonText: "حسناً",
//       });
//     },
//   });

//   // =====================================================
//   // UPDATE
//   // =====================================================

//   const updateMutation = useMutation({
//     mutationFn: async ({ id, payload }) => {
//       const response = await api.put(`/trip-source-allocations/${id}`, payload);

//       return response.data;
//     },

//     onSuccess: async () => {
//       await refreshAllocations();

//       setShowModal(false);
//       setEditingAllocation(null);
//       setSourceId("");
//       setSeats("");

//       await Swal.fire({
//         icon: "success",
//         title: "تم التعديل",
//         text: "تم تعديل حجز المقاعد بنجاح.",
//         confirmButtonText: "حسناً",
//       });
//     },

//     onError: (error) => {
//       Swal.fire({
//         icon: "error",
//         title: "حدث خطأ",
//         text: error?.response?.data?.message || "تعذر تعديل حجز المقاعد.",
//         confirmButtonText: "حسناً",
//       });
//     },
//   });

//   // =====================================================
//   // DELETE
//   // =====================================================

//   const deleteMutation = useMutation({
//     mutationFn: async (id) => {
//       const response = await api.delete(`/trip-source-allocations/${id}`);

//       return response.data;
//     },

//     onSuccess: async () => {
//       await refreshAllocations();

//       await Swal.fire({
//         icon: "success",
//         title: "تم الحذف",
//         text: "تم حذف حجز المقاعد.",
//         confirmButtonText: "حسناً",
//       });
//     },

//     onError: (error) => {
//       Swal.fire({
//         icon: "error",
//         title: "حدث خطأ",
//         text: error?.response?.data?.message || "تعذر حذف حجز المقاعد.",
//         confirmButtonText: "حسناً",
//       });
//     },
//   });

//   // =====================================================
//   // SAVING
//   // =====================================================

//   const saving =
//     createMutation.isPending ||
//     updateMutation.isPending ||
//     deleteMutation.isPending;

//   // =====================================================
//   // SUBMIT
//   // =====================================================

//   const handleSubmit = async (event) => {
//     event.preventDefault();

//     // ---------------------------------------------------
//     // VALIDATE SOURCE
//     // ---------------------------------------------------

//     if (!sourceId) {
//       await Swal.fire({
//         icon: "warning",
//         title: "اختر العميل",
//         text: "يجب اختيار عميل.",
//         confirmButtonText: "حسناً",
//       });

//       return;
//     }

//     // ---------------------------------------------------
//     // VALIDATE SEATS
//     // ---------------------------------------------------

//     const requestedSeats = Number(seats);

//     if (!Number.isFinite(requestedSeats) || requestedSeats < 1) {
//       await Swal.fire({
//         icon: "warning",
//         title: "عدد المقاعد غير صحيح",
//         text: "يجب إدخال عدد مقاعد أكبر من صفر.",
//         confirmButtonText: "حسناً",
//       });

//       return;
//     }

//     // ---------------------------------------------------
//     // PREVENT DUPLICATE SOURCE ON CREATE
//     // ---------------------------------------------------

//     if (!editingAllocation) {
//       const alreadyExists = allocations.some((allocation) => {
//         const existingSourceId =
//           allocation?.sourceId?._id ||
//           allocation?.sourceId ||
//           allocation?.source?._id ||
//           allocation?.source ||
//           "";

//         return String(existingSourceId) === String(sourceId);
//       });

//       if (alreadyExists) {
//         await Swal.fire({
//           icon: "warning",
//           title: "العميل محجوز بالفعل",
//           text: "هذا العميل لديه حجز مقاعد بالفعل. يمكنك تعديل الحجز الموجود.",
//           confirmButtonText: "حسناً",
//         });

//         return;
//       }
//     }

//     // ---------------------------------------------------
//     // CALCULATE NEW TOTAL
//     // ---------------------------------------------------

//     const oldSeats = editingAllocation
//       ? Number(editingAllocation?.seats || 0)
//       : 0;

//     const newSourceReserved = sourceReserved - oldSeats + requestedSeats;

//     const committedSeats = customerCount + newSourceReserved;

//     const availableBefore =
//       Number(totalSeats) - customerCount - (sourceReserved - oldSeats);

//     // ---------------------------------------------------
//     // OVER CAPACITY CONFIRMATION
//     // ---------------------------------------------------

//     if (
//       requestedSeats > availableBefore ||
//       committedSeats > Number(totalSeats)
//     ) {
//       const excess = Math.max(committedSeats - Number(totalSeats), 0);

//       const result = await Swal.fire({
//         icon: "warning",
//         title: "المقاعد غير كافية",
//         html: `
//           <div dir="rtl" style="line-height:1.8">
//             <div>
//               المقاعد المتاحة حالياً:
//               <strong>${Math.max(availableBefore, 0)}</strong>
//             </div>

//             <div>
//               عدد المقاعد المطلوب:
//               <strong>${requestedSeats}</strong>
//             </div>

//             ${
//               excess > 0
//                 ? `
//                   <div style="margin-top:8px">
//                     سيتجاوز الحجز السعة الإجمالية بـ
//                     <strong>${excess}</strong>
//                     مقعد.
//                   </div>
//                 `
//                 : ""
//             }

//             <div style="margin-top:12px">
//               هل تريد المتابعة وإضافة المقاعد؟
//             </div>
//           </div>
//         `,

//         showCancelButton: true,

//         confirmButtonText: "نعم، أضف المقاعد",

//         cancelButtonText: "إلغاء",

//         reverseButtons: true,
//       });

//       if (!result.isConfirmed) {
//         return;
//       }
//     }

//     // ---------------------------------------------------
//     // PAYLOAD
//     // ---------------------------------------------------

//     const payload = {
//       tripId,
//       sourceId,
//       seats: requestedSeats,
//     };

//     // ---------------------------------------------------
//     // UPDATE
//     // ---------------------------------------------------

//     if (editingAllocation) {
//       updateMutation.mutate({
//         id: editingAllocation._id,
//         payload: {
//           seats: requestedSeats,
//         },
//       });

//       return;
//     }

//     // ---------------------------------------------------
//     // CREATE
//     // ---------------------------------------------------

//     createMutation.mutate(payload);
//   };

//   // =====================================================
//   // DELETE
//   // =====================================================

//   const handleDelete = async (allocation) => {
//     const sourceName = getSourceName(allocation);

//     const result = await Swal.fire({
//       icon: "warning",

//       title: "حذف حجز المقاعد؟",

//       html: `
//         <div dir="rtl">
//           هل تريد حذف حجز
//           <strong>${sourceName}</strong>
//           بعدد
//           <strong>${Number(allocation?.seats || 0)}</strong>
//           مقعد؟
//         </div>
//       `,

//       showCancelButton: true,

//       confirmButtonText: "نعم، احذف",

//       cancelButtonText: "إلغاء",

//       reverseButtons: true,
//     });

//     if (!result.isConfirmed) {
//       return;
//     }

//     deleteMutation.mutate(allocation._id);
//   };

//   // =====================================================
//   // LOADING
//   // =====================================================

//   const loading = allocationsLoading || statisticsLoading;

//   // =====================================================
//   // RENDER
//   // =====================================================

//   return (
//     <>
//       <section
//         dir="rtl"
//         className="
//           mt-6
//           rounded-2xl
//           border
//           border-slate-200
//           bg-white
//           shadow-sm
//         "
//       >
//         {/* =================================================
//             HEADER
//         ================================================= */}

//         <div
//           className="
//             flex
//             flex-col
//             gap-4
//             border-b
//             border-slate-200
//             p-5
//             sm:flex-row
//             sm:items-center
//             sm:justify-between
//           "
//         >
//           <div>
//             <div className="flex items-center gap-3">
//               <div
//                 className="
//                   flex
//                   h-10
//                   w-10
//                   items-center
//                   justify-center
//                   rounded-xl
//                   bg-slate-100
//                   text-slate-700
//                 "
//               >
//                 <Users size={20} />
//               </div>

//               <div>
//                 <h2
//                   className="
//                     text-lg
//                     font-bold
//                     text-slate-900
//                   "
//                 >
//                   حجز مقاعد للعملاء
//                 </h2>

//                 <p
//                   className="
//                     mt-1
//                     text-sm
//                     text-slate-500
//                   "
//                 >
//                   المقاعد الإضافية المحجوزة لكل عميل
//                 </p>
//               </div>
//             </div>
//           </div>

//           {canCreate && (
//             <button
//               type="button"
//               onClick={openCreateModal}
//               className="
//                 inline-flex
//                 items-center
//                 justify-center
//                 gap-2
//                 rounded-xl
//                 bg-slate-900
//                 px-4
//                 py-2.5
//                 text-sm
//                 font-semibold
//                 text-white
//                 transition
//                 hover:bg-slate-800
//               "
//             >
//               <Plus size={18} />
//               حجز مقاعد لعميل
//             </button>
//           )}
//         </div>

//         {/* =================================================
//             SUMMARY
//         ================================================= */}

//         <div
//           className="
//             grid
//             grid-cols-1
//             gap-3
//             p-5
//             sm:grid-cols-3
//           "
//         >
//           <div
//             className="
//               rounded-xl
//               border
//               border-slate-200
//               bg-slate-50
//               p-4
//             "
//           >
//             <div
//               className="
//                 text-sm
//                 text-slate-500
//               "
//             >
//               إجمالي المقاعد
//             </div>

//             <div
//               className="
//                 mt-1
//                 text-2xl
//                 font-bold
//                 text-slate-900
//               "
//             >
//               {Number(totalSeats)}
//             </div>
//           </div>

//           <div
//             className="
//               rounded-xl
//               border
//               border-slate-200
//               bg-slate-50
//               p-4
//             "
//           >
//             <div
//               className="
//                 text-sm
//                 text-slate-500
//               "
//             >
//               محجوزة للعملاء
//             </div>

//             <div
//               className="
//                 mt-1
//                 text-2xl
//                 font-bold
//                 text-slate-900
//               "
//             >
//               {sourceReserved}
//             </div>
//           </div>

//           <div
//             className="
//               rounded-xl
//               border
//               border-slate-200
//               bg-slate-50
//               p-4
//             "
//           >
//             <div
//               className="
//                 text-sm
//                 text-slate-500
//               "
//             >
//               المقاعد الشاغرة
//             </div>

//             <div
//               className="
//                 mt-1
//                 text-2xl
//                 font-bold
//                 text-slate-900
//               "
//             >
//               {freeSeats}
//             </div>
//           </div>
//         </div>

//         {/* =================================================
//             ALLOCATIONS
//         ================================================= */}

//         <div className="px-5 pb-5">
//           {loading ? (
//             <div
//               className="
//                 flex
//                 items-center
//                 justify-center
//                 py-10
//                 text-slate-500
//               "
//             >
//               <Loader2 size={22} className="animate-spin" />
//             </div>
//           ) : allocations.length === 0 ? (
//             <div
//               className="
//                 rounded-xl
//                 border
//                 border-dashed
//                 border-slate-300
//                 bg-slate-50
//                 px-5
//                 py-10
//                 text-center
//               "
//             >
//               <Users
//                 size={30}
//                 className="
//                   mx-auto
//                   text-slate-400
//                 "
//               />

//               <p
//                 className="
//                   mt-3
//                   text-sm
//                   font-medium
//                   text-slate-600
//                 "
//               >
//                 لا توجد مقاعد محجوزة للعملاء
//               </p>

//               {canCreate && (
//                 <button
//                   type="button"
//                   onClick={openCreateModal}
//                   className="
//                     mt-4
//                     text-sm
//                     font-semibold
//                     text-slate-900
//                     underline
//                     underline-offset-4
//                   "
//                 >
//                   حجز مقاعد لعميل
//                 </button>
//               )}
//             </div>
//           ) : (
//             <div
//               className="
//                 overflow-hidden
//                 rounded-xl
//                 border
//                 border-slate-200
//               "
//             >
//               {allocations.map((allocation, index) => {
//                 const sourceName = getSourceName(allocation);

//                 const allocationSeats = Number(allocation?.seats || 0);

//                 return (
//                   <div
//                     key={allocation?._id || index}
//                     className={`
//                         flex
//                         flex-col
//                         gap-4
//                         p-4
//                         sm:flex-row
//                         sm:items-center
//                         sm:justify-between
//                         ${
//                           index !== allocations.length - 1
//                             ? "border-b border-slate-200"
//                             : ""
//                         }
//                       `}
//                   >
//                     <div
//                       className="
//                           flex
//                           min-w-0
//                           items-center
//                           gap-3
//                         "
//                     >
//                       <div
//                         className="
//                             flex
//                             h-10
//                             w-10
//                             shrink-0
//                             items-center
//                             justify-center
//                             rounded-xl
//                             bg-slate-100
//                             text-slate-700
//                           "
//                       >
//                         <Users size={18} />
//                       </div>

//                       <div className="min-w-0">
//                         <div
//                           className="
//                               truncate
//                               font-semibold
//                               text-slate-900
//                             "
//                         >
//                           {sourceName}
//                         </div>

//                         <div
//                           className="
//                               mt-1
//                               text-sm
//                               text-slate-500
//                             "
//                         >
//                           {allocationSeats} مقعد
//                         </div>
//                       </div>
//                     </div>

//                     <div
//                       className="
//                           flex
//                           items-center
//                           gap-2
//                         "
//                     >
//                       {canUpdate && (
//                         <button
//                           type="button"
//                           onClick={() => openEditModal(allocation)}
//                           disabled={saving}
//                           className="
//                               inline-flex
//                               items-center
//                               gap-2
//                               rounded-lg
//                               border
//                               border-slate-200
//                               px-3
//                               py-2
//                               text-sm
//                               font-medium
//                               text-slate-700
//                               transition
//                               hover:bg-slate-50
//                               disabled:cursor-not-allowed
//                               disabled:opacity-50
//                             "
//                         >
//                           <Pencil size={16} />
//                           تعديل
//                         </button>
//                       )}

//                       {canDelete && (
//                         <button
//                           type="button"
//                           onClick={() => handleDelete(allocation)}
//                           disabled={saving}
//                           className="
//                               inline-flex
//                               items-center
//                               gap-2
//                               rounded-lg
//                               border
//                               border-red-200
//                               px-3
//                               py-2
//                               text-sm
//                               font-medium
//                               text-red-600
//                               transition
//                               hover:bg-red-50
//                               disabled:cursor-not-allowed
//                               disabled:opacity-50
//                             "
//                         >
//                           <Trash2 size={16} />
//                           حذف
//                         </button>
//                       )}
//                     </div>
//                   </div>
//                 );
//               })}
//             </div>
//           )}
//         </div>
//       </section>

//       {/* =====================================================
//           MODAL
//       ===================================================== */}

//       {showModal && (
//         <div
//           dir="rtl"
//           className="
//             fixed
//             inset-0
//             z-[9999]
//             flex
//             items-center
//             justify-center
//             bg-slate-950/50
//             p-4
//             backdrop-blur-sm
//           "
//           onMouseDown={(event) => {
//             if (event.target === event.currentTarget) {
//               closeModal();
//             }
//           }}
//         >
//           <div
//             className="
//               w-full
//               max-w-md
//               overflow-hidden
//               rounded-2xl
//               bg-white
//               shadow-2xl
//             "
//           >
//             {/* =================================================
//                 MODAL HEADER
//             ================================================= */}

//             <div
//               className="
//                 flex
//                 items-center
//                 justify-between
//                 border-b
//                 border-slate-200
//                 px-5
//                 py-4
//               "
//             >
//               <div>
//                 <h3
//                   className="
//                     text-lg
//                     font-bold
//                     text-slate-900
//                   "
//                 >
//                   {editingAllocation ? "تعديل حجز المقاعد" : "حجز مقاعد لعميل"}
//                 </h3>

//                 <p
//                   className="
//                     mt-1
//                     text-sm
//                     text-slate-500
//                   "
//                 >
//                   اختر العميل وحدد عدد المقاعد
//                 </p>
//               </div>

//               <button
//                 type="button"
//                 onClick={closeModal}
//                 disabled={saving}
//                 className="
//                   rounded-lg
//                   p-2
//                   text-slate-400
//                   transition
//                   hover:bg-slate-100
//                   hover:text-slate-700
//                   disabled:opacity-50
//                 "
//               >
//                 <X size={20} />
//               </button>
//             </div>

//             {/* =================================================
//                 FORM
//             ================================================= */}

//             <form onSubmit={handleSubmit} className="p-5">
//               {/* =================================================
//                   SOURCE
//               ================================================= */}

//               <div>
//                 <label
//                   className="
//                     mb-2
//                     block
//                     text-sm
//                     font-semibold
//                     text-slate-700
//                   "
//                 >
//                   العميل
//                 </label>

//                 <select
//                   value={sourceId}
//                   onChange={(event) => setSourceId(event.target.value)}
//                   disabled={saving || sourcesLoading || !!editingAllocation}
//                   className="
//                     w-full
//                     rounded-xl
//                     border
//                     border-slate-300
//                     bg-white
//                     px-3
//                     py-3
//                     text-sm
//                     text-slate-900
//                     outline-none
//                     transition
//                     focus:border-slate-500
//                     focus:ring-2
//                     focus:ring-slate-200
//                     disabled:cursor-not-allowed
//                     disabled:bg-slate-100
//                   "
//                 >
//                   <option value="">اختر العميل</option>

//                   {sources.map((source) => (
//                     <option key={source._id} value={source._id}>
//                       {source.name}
//                     </option>
//                   ))}
//                 </select>

//                 {sourcesLoading && (
//                   <div
//                     className="
//                       mt-2
//                       flex
//                       items-center
//                       gap-2
//                       text-xs
//                       text-slate-500
//                     "
//                   >
//                     <Loader2 size={14} className="animate-spin" />
//                     جاري تحميل العملاء...
//                   </div>
//                 )}
//               </div>

//               {/* =================================================
//                   SEATS
//               ================================================= */}

//               <div className="mt-5">
//                 <label
//                   className="
//                     mb-2
//                     block
//                     text-sm
//                     font-semibold
//                     text-slate-700
//                   "
//                 >
//                   عدد المقاعد
//                 </label>

//                 <input
//                   type="number"
//                   min="1"
//                   step="1"
//                   value={seats}
//                   onChange={(event) => setSeats(event.target.value)}
//                   disabled={saving}
//                   placeholder="مثال: 10"
//                   className="
//                     w-full
//                     rounded-xl
//                     border
//                     border-slate-300
//                     bg-white
//                     px-3
//                     py-3
//                     text-sm
//                     text-slate-900
//                     outline-none
//                     transition
//                     focus:border-slate-500
//                     focus:ring-2
//                     focus:ring-slate-200
//                     disabled:cursor-not-allowed
//                     disabled:bg-slate-100
//                   "
//                 />

//                 <div
//                   className="
//                     mt-2
//                     flex
//                     items-center
//                     justify-between
//                     text-xs
//                     text-slate-500
//                   "
//                 >
//                   <span>المقاعد الشاغرة حالياً</span>

//                   <strong
//                     className="
//                       text-slate-700
//                     "
//                   >
//                     {freeSeats}
//                   </strong>
//                 </div>
//               </div>

//               {/* =================================================
//                   WARNING
//               ================================================= */}

//               <div
//                 className="
//                   mt-5
//                   flex
//                   gap-3
//                   rounded-xl
//                   border
//                   border-amber-200
//                   bg-amber-50
//                   p-3
//                 "
//               >
//                 <AlertTriangle
//                   size={18}
//                   className="
//                     mt-0.5
//                     shrink-0
//                     text-amber-600
//                   "
//                 />

//                 <p
//                   className="
//                     text-xs
//                     leading-6
//                     text-amber-800
//                   "
//                 >
//                   إذا تجاوز عدد المقاعد المحجوزة السعة المتاحة، سيظهر لك تأكيد
//                   قبل الحفظ ويمكنك المتابعة إذا أردت.
//                 </p>
//               </div>

//               {/* =================================================
//                   BUTTONS
//               ================================================= */}

//               <div
//                 className="
//                   mt-6
//                   flex
//                   items-center
//                   gap-3
//                 "
//               >
//                 <button
//                   type="submit"
//                   disabled={saving}
//                   className="
//                     flex
//                     flex-1
//                     items-center
//                     justify-center
//                     gap-2
//                     rounded-xl
//                     bg-slate-900
//                     px-4
//                     py-3
//                     text-sm
//                     font-semibold
//                     text-white
//                     transition
//                     hover:bg-slate-800
//                     disabled:cursor-not-allowed
//                     disabled:opacity-50
//                   "
//                 >
//                   {saving ? (
//                     <Loader2 size={18} className="animate-spin" />
//                   ) : (
//                     <Check size={18} />
//                   )}

//                   {editingAllocation ? "حفظ التعديل" : "حجز المقاعد"}
//                 </button>

//                 <button
//                   type="button"
//                   onClick={closeModal}
//                   disabled={saving}
//                   className="
//                     rounded-xl
//                     border
//                     border-slate-200
//                     px-4
//                     py-3
//                     text-sm
//                     font-semibold
//                     text-slate-700
//                     transition
//                     hover:bg-slate-50
//                     disabled:opacity-50
//                   "
//                 >
//                   إلغاء
//                 </button>
//               </div>
//             </form>
//           </div>
//         </div>
//       )}
//     </>
//   );
// }
