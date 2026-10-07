// import { useMemo, useState } from "react";
// import { useQueryClient } from "@tanstack/react-query";

// import {
//   UserRound,
//   Users,
//   BedDouble,
//   Download,
//   Check,
//   Pencil,
//   Eye,
//   Trash2,
//   Loader2,
//   Plus,
//   UserCircle,
//   ArrowUp,
//   ArrowDown,
//   ArrowUpDown,
//   X,
//   RotateCcw,
// } from "lucide-react";

// import Swal from "sweetalert2";

// import * as XLSX from "xlsx";

// import CustomerModal from "./CustomerModal";
// import CustomerInfoModal from "./CustomerInfoModal";
// import CustomerTripRoomModal from "./CustomerTripRoomModal";
// import DocumentStatus from "./DocumentStatus";
// import DocumentPreview from "./DocumentPreview";

// import {
//   getCustomerResponsibleName,
//   getCustomerHotelName,
//   getCustomerRoomCapacity,
//   getCustomerRoomId,
//   getCustomerRoomRelation,
//   getCustomerAccountData,
//   normalizeCustomerNotes,
//   formatCustomerDate,
//   getCustomerPermissions,
//   deleteCustomerRequest,
//   getCustomerRequest,
// } from "./hooks/useCustomers";

// /* ============================================================
//    FILTERABLE HEADER
// ============================================================ */

// function FilterableHeader({
//   label,
//   filterKey,
//   filterValue,
//   onFilterChange,
//   onSort,
//   sortConfig,
//   align = "right",
//   className = "",
//   filterType = "text",
//   options = [],
// }) {
//   const isSorted = sortConfig.key === filterKey;

//   const alignment =
//     align === "center" ? "justify-center" : "justify-start";

//   return (
//     <th
//       className={`
//         border-l
//         border-slate-200
//         px-3
//         py-2
//         text-xs
//         font-bold
//         text-slate-600
//         ${className}
//       `}
//     >
//       <div className="flex flex-col gap-2">
//         {/* TITLE + SORT */}

//         <div
//           className={`
//             flex
//             items-center
//             gap-2
//             ${alignment}
//           `}
//         >
//           <span className="truncate">{label}</span>

//           <button
//             type="button"
//             onClick={() => onSort(filterKey)}
//             className={`
//               inline-flex
//               h-6
//               w-6
//               shrink-0
//               items-center
//               justify-center
//               rounded-md
//               transition
//               ${isSorted
//                 ? "bg-blue-100 text-blue-600"
//                 : "text-slate-400 hover:bg-slate-200 hover:text-slate-600"
//               }
//             `}
//             title={
//               !isSorted
//                 ? "ترتيب تصاعدي"
//                 : sortConfig.direction === "asc"
//                   ? "ترتيب تنازلي"
//                   : "إلغاء الترتيب"
//             }
//           >
//             {!isSorted && <ArrowUpDown size={14} />}

//             {isSorted && sortConfig.direction === "asc" && (
//               <ArrowUp size={14} />
//             )}

//             {isSorted && sortConfig.direction === "desc" && (
//               <ArrowDown size={14} />
//             )}
//           </button>
//         </div>

//         {/* FILTER */}

//         {filterType === "select" ? (
//           <div className="relative">
//             <select
//               value={filterValue || ""}
//               onChange={(e) =>
//                 onFilterChange(filterKey, e.target.value)
//               }
//               className="
//                 h-8
//                 w-full
//                 appearance-none
//                 rounded-lg
//                 border
//                 border-slate-200
//                 bg-white
//                 px-2.5
//                 text-[11px]
//                 font-medium
//                 text-slate-700
//                 outline-none
//                 transition
//                 focus:border-blue-400
//                 focus:ring-2
//                 focus:ring-blue-100
//               "
//             >
//               <option value="">الكل</option>

//               {options.map((option) => (
//                 <option key={option.value} value={option.value}>
//                   {option.label}
//                 </option>
//               ))}
//             </select>
//           </div>
//         ) : (
//           <div className="relative">
//             <input
//               type="text"
//               value={filterValue || ""}
//               onChange={(e) =>
//                 onFilterChange(filterKey, e.target.value)
//               }
//               placeholder="فلترة..."
//               className="
//                 h-8
//                 w-full
//                 rounded-lg
//                 border
//                 border-slate-200
//                 bg-white
//                 px-2.5
//                 pl-7
//                 text-[11px]
//                 font-medium
//                 text-slate-700
//                 outline-none
//                 transition
//                 placeholder:text-slate-300
//                 focus:border-blue-400
//                 focus:ring-2
//                 focus:ring-blue-100
//               "
//             />

//             {filterValue && (
//               <button
//                 type="button"
//                 onClick={() => onFilterChange(filterKey, "")}
//                 className="
//                   absolute
//                   left-1.5
//                   top-1/2
//                   flex
//                   h-5
//                   w-5
//                   -translate-y-1/2
//                   items-center
//                   justify-center
//                   rounded-md
//                   text-slate-400
//                   transition
//                   hover:bg-red-50
//                   hover:text-red-500
//                 "
//                 title="مسح الفلتر"
//               >
//                 <X size={12} />
//               </button>
//             )}
//           </div>
//         )}
//       </div>
//     </th>
//   );
// }

// /* ============================================================
//    MAIN TABLE
// ============================================================ */

// export default function CustomersTable({
//   customers = [],
//   allCustomers = [],
//   onInfo,
//   selectedCustomerIds = [],
//   selectableCustomerIds = [],
//   onToggleSelect,
//   onSelectAll,
//   onClearSelection,
//   hasPermission,
// }) {
//   const queryClient = useQueryClient();

//   /* ==========================================================
//      ACTIVE CUSTOMER / MODALS
//   ========================================================== */

//   const [activeCustomer, setActiveCustomer] = useState(null);

//   const [activeCustomerRoom, setActiveCustomerRoom] = useState(null);

//   const [showEditModal, setShowEditModal] = useState(false);

//   const [showInfoModal, setShowInfoModal] = useState(false);

//   const [loadingInfoCustomerId, setLoadingInfoCustomerId] =
//     useState(null);

//   const [showTripRoomModal, setShowTripRoomModal] = useState(false);

//   const [deletingCustomerId, setDeletingCustomerId] = useState(null);

//   /* ==========================================================
//      ADD CUSTOMER TO ROOM
//   ========================================================== */

//   const [addCustomerRoom, setAddCustomerRoom] = useState(null);

//   const canCreateCustomer = hasPermission?.("customers.create");

//   const openAddCustomer = (room, tripId) => {
//     if (!room) {
//       return;
//     }

//     if (!canCreateCustomer) {
//       return;
//     }

//     setAddCustomerRoom({
//       room,
//       tripId,
//     });
//   };

//   const closeAddCustomer = () => {
//     setAddCustomerRoom(null);
//   };

//   /* ==========================================================
//      DOCUMENT PREVIEW
//   ========================================================== */

//   const [preview, setPreview] = useState(null);

//   const openPreview = (type, image) => {
//     if (!image) {
//       return;
//     }

//     setPreview({
//       type,
//       image,
//     });
//   };

//   const closePreview = () => {
//     setPreview(null);
//   };

//   /* ==========================================================
//      FILTERS / SORT
//   ========================================================== */

//   const [columnFilters, setColumnFilters] = useState({});

//   const [sortConfig, setSortConfig] = useState({
//     key: null,
//     direction: null,
//   });

//   const setColumnFilter = (key, value) => {
//     setColumnFilters((prev) => {
//       if (!value) {
//         const next = { ...prev };

//         delete next[key];

//         return next;
//       }

//       return {
//         ...prev,
//         [key]: value,
//       };
//     });
//   };

//   /*
//    * SORT CYCLE:
//    *
//    * none
//    *   ↓
//    * ascending
//    *   ↓
//    * descending
//    *   ↓
//    * none
//    */

//   const toggleSort = (key) => {
//     setSortConfig((prev) => {
//       if (prev.key !== key) {
//         return {
//           key,
//           direction: "asc",
//         };
//       }

//       if (prev.direction === "asc") {
//         return {
//           key,
//           direction: "desc",
//         };
//       }

//       return {
//         key: null,
//         direction: null,
//       };
//     });
//   };

//   /* ==========================================================
//      RESET FUNCTIONS
//   ========================================================== */

//   const clearSort = () => {
//     setSortConfig({
//       key: null,
//       direction: null,
//     });
//   };

//   const clearAllFilters = () => {
//     setColumnFilters({});
//   };

//   const resetTable = () => {
//     setColumnFilters({});

//     setSortConfig({
//       key: null,
//       direction: null,
//     });
//   };

//   const activeFilterCount = Object.values(columnFilters).filter(
//     (value) => String(value || "").trim() !== "",
//   ).length;

//   const hasActiveSort =
//     Boolean(sortConfig.key) && Boolean(sortConfig.direction);

//   const hasTableState = activeFilterCount > 0 || hasActiveSort;

//   const showAddRoomRows = !hasTableState;

//   /* ==========================================================
//      ROOM COLORS
//   ========================================================== */

//   const roomColors = [
//     {
//       row: "bg-blue-50/60 hover:bg-blue-100/70",
//       sticky: "bg-blue-50/80 group-hover:bg-blue-100",
//       border: "border-blue-100",
//     },
//     {
//       row: "bg-emerald-50/60 hover:bg-emerald-100/70",
//       sticky: "bg-emerald-50/80 group-hover:bg-emerald-100",
//       border: "border-emerald-100",
//     },
//     {
//       row: "bg-violet-50/60 hover:bg-violet-100/70",
//       sticky: "bg-violet-50/80 group-hover:bg-violet-100",
//       border: "border-violet-100",
//     },
//     {
//       row: "bg-amber-50/60 hover:bg-amber-100/70",
//       sticky: "bg-amber-50/80 group-hover:bg-amber-100",
//       border: "border-amber-100",
//     },
//     {
//       row: "bg-rose-50/60 hover:bg-rose-100/70",
//       sticky: "bg-rose-50/80 group-hover:bg-rose-100",
//       border: "border-rose-100",
//     },
//     {
//       row: "bg-cyan-50/60 hover:bg-cyan-100/70",
//       sticky: "bg-cyan-50/80 group-hover:bg-cyan-100",
//       border: "border-cyan-100",
//     },
//     {
//       row: "bg-orange-50/60 hover:bg-orange-100/70",
//       sticky: "bg-orange-50/80 group-hover:bg-orange-100",
//       border: "border-orange-100",
//     },
//     {
//       row: "bg-indigo-50/60 hover:bg-indigo-100/70",
//       sticky: "bg-indigo-50/80 group-hover:bg-indigo-100",
//       border: "border-indigo-100",
//     },
//   ];

//   /* ==========================================================
//      FILTER + SORT CUSTOMERS
//   ========================================================== */

//   const filteredAndSortedCustomers = useMemo(() => {
//     const getColumnValue = (item, key) => {
//       const customer = item?.customer || {};
//       const hotel = item?.hotel || null;
//       const room = item?.room || null;

//       /*
//        * DIRECT CUSTOMER NAME FIELDS
//        *
//        * DB:
//        * arFirstName
//        * arLastName
//        * frFirstName
//        * frLastName
//        */

//       const arabicFirstName = customer?.arFirstName || "";
//       const arabicLastName = customer?.arLastName || "";
//       const frenchFirstName = customer?.frFirstName || "";
//       const frenchLastName = customer?.frLastName || "";

//       const { sourceName, sourcePhone, accountPhone } =
//         getCustomerAccountData(customer);

//       const responsibleName =
//         getCustomerResponsibleName(customer);

//       const passport = customer?.passportId;
//       const visa = customer?.visaId;
//       const ticket = customer?.ticketId;

//       switch (key) {
//         case "arabicFirstName":
//           return arabicFirstName;

//         case "arabicLastName":
//           return arabicLastName;

//         case "frenchFirstName":
//           return frenchFirstName;

//         case "frenchLastName":
//           return frenchLastName;

//         case "passport":
//           return passport?.number || "";

//         case "passportExpiry":
//           return passport?.expiryDate || "";

//         case "client":
//           return `${sourceName || ""} ${sourcePhone || ""}`;

//         case "account":
//           return `${responsibleName || ""} ${accountPhone || ""}`;

//         case "roomCapacity":
//           return Number(getCustomerRoomCapacity(room) || 0);

//         case "relation":
//           return getCustomerRoomRelation(room) || "";

//         case "hotel":
//           return getCustomerHotelName(hotel) || "";

//         case "notes":
//           return normalizeCustomerNotes(customer).join(" ");

//         case "visa":
//           if (customer?.visaRequired === false) {
//             return "غير مطلوبة";
//           }

//           return visa?.image
//             ? "تم إصدار التأشيرة"
//             : "في انتظار التأشيرة";

//         case "ticket":
//           if (customer?.ticketRequired === false) {
//             return "غير مطلوبة";
//           }

//           return ticket?.image
//             ? "تم إصدار التذكرة"
//             : "في انتظار التذكرة";

//         default:
//           return "";
//       }
//     };

//     let result = [...customers];

//     /* --------------------------------------------------------
//        FILTER
//     -------------------------------------------------------- */

//     Object.entries(columnFilters).forEach(
//       ([key, filterValue]) => {
//         const filter = String(filterValue || "")
//           .trim()
//           .toLowerCase();

//         if (!filter) {
//           return;
//         }

//         result = result.filter((item) => {
//           const value = getColumnValue(item, key);

//           return String(value ?? "")
//             .toLowerCase()
//             .includes(filter);
//         });
//       },
//     );

//     /* --------------------------------------------------------
//        SORT
//     -------------------------------------------------------- */

//     if (sortConfig.key) {
//       result.sort((a, b) => {
//         const aValue = getColumnValue(a, sortConfig.key);

//         const bValue = getColumnValue(b, sortConfig.key);

//         const aEmpty =
//           aValue === null ||
//           aValue === undefined ||
//           String(aValue).trim() === "";

//         const bEmpty =
//           bValue === null ||
//           bValue === undefined ||
//           String(bValue).trim() === "";

//         if (aEmpty && bEmpty) {
//           return 0;
//         }

//         if (aEmpty) {
//           return 1;
//         }

//         if (bEmpty) {
//           return -1;
//         }

//         /* NUMERIC */

//         if (
//           typeof aValue === "number" &&
//           typeof bValue === "number"
//         ) {
//           const comparison = aValue - bValue;

//           return sortConfig.direction === "asc"
//             ? comparison
//             : -comparison;
//         }

//         /* DATE */

//         if (sortConfig.key === "passportExpiry") {
//           const aDate = new Date(aValue).getTime();
//           const bDate = new Date(bValue).getTime();

//           const comparison = aDate - bDate;

//           return sortConfig.direction === "asc"
//             ? comparison
//             : -comparison;
//         }

//         /* TEXT */

//         const comparison = String(aValue).localeCompare(
//           String(bValue),
//           "ar",
//           {
//             numeric: true,
//             sensitivity: "base",
//           },
//         );

//         return sortConfig.direction === "asc"
//           ? comparison
//           : -comparison;
//       });
//     }

//     return result;
//   }, [customers, columnFilters, sortConfig]);

//   /* ==========================================================
//      ROOM COLOR MAP
//   ========================================================== */

//   const roomColorMap = useMemo(() => {
//     const map = {};

//     filteredAndSortedCustomers.forEach((item) => {
//       const room = item?.room || null;

//       const roomId = getCustomerRoomId(room);

//       if (!roomId) {
//         return;
//       }

//       const roomKey = String(roomId);

//       if (!map[roomKey]) {
//         const usedColors = Object.keys(map).length;

//         map[roomKey] =
//           roomColors[usedColors % roomColors.length];
//       }
//     });

//     return map;
//   }, [filteredAndSortedCustomers]);

//   const getRoomColors = (room) => {
//     const roomId = getCustomerRoomId(room);

//     if (!roomId) {
//       return {
//         row: "bg-slate-50 hover:bg-slate-100",
//         sticky: "bg-slate-50 group-hover:bg-slate-100",
//         border: "border-slate-100",
//       };
//     }

//     const roomKey = String(roomId);

//     return (
//       roomColorMap[roomKey] || {
//         row: "bg-slate-50 hover:bg-slate-100",
//         sticky: "bg-slate-50 group-hover:bg-slate-100",
//         border: "border-slate-100",
//       }
//     );
//   };

//   /* ==========================================================
//      ROOM OCCUPANCY
//   ========================================================== */

//   const roomStats = useMemo(() => {
//     const map = new Map();

//     allCustomers.forEach((hotelGroup) => {
//       const rooms = Array.isArray(hotelGroup?.rooms)
//         ? hotelGroup.rooms
//         : [];

//       rooms.forEach((room) => {
//         const roomId = getCustomerRoomId(room);

//         if (!roomId) {
//           return;
//         }

//         const roomKey = String(roomId);

//         const roomCustomers = Array.isArray(room?.customers)
//           ? room.customers
//           : [];

//         map.set(roomKey, {
//           room,
//           occupied: roomCustomers.length,
//           capacity: Number(room?.capacity || 0),
//         });
//       });
//     });

//     return map;
//   }, [allCustomers]);

//   /* ==========================================================
//      LAST VISIBLE CUSTOMER INDEX
//   ========================================================== */

//   const lastCustomerIndexByRoom = useMemo(() => {
//     const map = new Map();

//     filteredAndSortedCustomers.forEach((item, index) => {
//       const room = item?.room || null;

//       const roomId = getCustomerRoomId(room);

//       if (!roomId) {
//         return;
//       }

//       map.set(String(roomId), index);
//     });

//     return map;
//   }, [filteredAndSortedCustomers]);

//   /* ==========================================================
//      SELECTION
//   ========================================================== */

//   const selectedSet = useMemo(
//     () => new Set(selectedCustomerIds.map(String)),
//     [selectedCustomerIds],
//   );

//   const selectableSet = useMemo(
//     () => new Set(selectableCustomerIds.map(String)),
//     [selectableCustomerIds],
//   );

//   const allVisibleSelected =
//     selectableCustomerIds.length > 0 &&
//     selectableCustomerIds.every((id) =>
//       selectedSet.has(String(id)),
//     );

//   const selectedCount = selectedCustomerIds.length;

//   const handleToggleSelect = (customer) => {
//     if (!customer?._id) {
//       return;
//     }

//     const customerId = String(customer._id);

//     if (!selectableSet.has(customerId)) {
//       return;
//     }

//     onToggleSelect?.(customer);
//   };

//   const handleSelectAll = () => {
//     if (selectableCustomerIds.length === 0) {
//       return;
//     }

//     if (allVisibleSelected) {
//       onClearSelection?.();
//       return;
//     }

//     onSelectAll?.();
//   };

//   /* ==========================================================
//      ACTIONS
//   ========================================================== */

//   const openEdit = (customer, room) => {
//     const { canUpdateCustomer } =
//       getCustomerPermissions(customer);

//     if (!canUpdateCustomer) {
//       return;
//     }

//     setActiveCustomer(customer);
//     setActiveCustomerRoom(room || null);
//     setShowEditModal(true);
//   };

//   const openInfo = async (customer) => {
//     const customerId = customer?._id;

//     if (!customerId) {
//       return;
//     }

//     if (loadingInfoCustomerId !== null) {
//       return;
//     }

//     try {
//       setLoadingInfoCustomerId(String(customerId));

//       const fullCustomer =
//         await getCustomerRequest(customerId);

//       if (!fullCustomer) {
//         await Swal.fire({
//           icon: "warning",
//           title: "لم يتم العثور على المعتمر",
//           text: "تعذر العثور على بيانات المعتمر المطلوبة.",
//           confirmButtonText: "حسناً",
//           confirmButtonColor: "#2563eb",
//           customClass: {
//             popup: "rounded-3xl",
//             confirmButton: "rounded-xl px-6 py-2.5",
//           },
//         });

//         return;
//       }

//       setActiveCustomer(fullCustomer);

//       setShowInfoModal(true);
//     } catch (error) {
//       console.error("GET CUSTOMER INFO ERROR:", error);

//       const data = error?.response?.data;

//       await Swal.fire({
//         icon: "error",
//         title: "تعذر تحميل بيانات المعتمر",
//         text:
//           data?.message ||
//           data?.error ||
//           error?.message ||
//           "حدث خطأ أثناء تحميل بيانات المعتمر.",
//         confirmButtonText: "حسناً",
//         confirmButtonColor: "#2563eb",
//         customClass: {
//           popup: "rounded-3xl",
//           confirmButton: "rounded-xl px-6 py-2.5",
//         },
//       });
//     } finally {
//       setLoadingInfoCustomerId(null);
//     }
//   };

//   const openTripRoom = (customer) => {
//     const { canUpdateCustomer } =
//       getCustomerPermissions(customer);

//     if (!canUpdateCustomer) {
//       return;
//     }

//     setActiveCustomer(customer);
//     setShowTripRoomModal(true);
//   };

//   const closeEditModal = () => {
//     setShowEditModal(false);
//     setActiveCustomer(null);
//     setActiveCustomerRoom(null);
//   };

//   const closeInfoModal = () => {
//     setShowInfoModal(false);
//     setActiveCustomer(null);
//   };

//   const closeTripRoomModal = () => {
//     setShowTripRoomModal(false);
//     setActiveCustomer(null);
//   };

//   /* ==========================================================
//      DELETE CUSTOMER
//   ========================================================== */

//   const deleteCustomer = async (customer) => {
//     const { canDeleteCustomer } =
//       getCustomerPermissions(customer);

//     if (!canDeleteCustomer) {
//       return;
//     }

//     if (!customer?._id) {
//       return;
//     }

//     if (deletingCustomerId !== null) {
//       return;
//     }

//     const result = await Swal.fire({
//       icon: "warning",
//       title: "حذف المعتمر؟",
//       text: "سيتم حذف هذا المعتمر نهائياً. هذا الإجراء لا يمكن التراجع عنه.",
//       showCancelButton: true,
//       confirmButtonText: "نعم، حذف",
//       cancelButtonText: "إلغاء",
//       confirmButtonColor: "#ef4444",
//       cancelButtonColor: "#64748b",
//       reverseButtons: true,
//       customClass: {
//         popup: "rounded-3xl",
//         confirmButton: "rounded-xl px-6 py-2.5",
//         cancelButton: "rounded-xl px-6 py-2.5",
//       },
//     });

//     if (!result.isConfirmed) {
//       return;
//     }

//     try {
//       setDeletingCustomerId(String(customer._id));

//       await deleteCustomerRequest(customer._id);

//       if (selectedCustomerIds.includes(String(customer._id))) {
//         onToggleSelect?.(customer);
//       }

//       await queryClient.invalidateQueries({
//         queryKey: ["customers"],
//       });

//       await queryClient.invalidateQueries({
//         queryKey: ["accounts"],
//       });

//       await queryClient.invalidateQueries({
//         queryKey: ["rooms"],
//       });

//       await queryClient.invalidateQueries({
//         queryKey: ["passports"],
//       });

//       await queryClient.invalidateQueries({
//         queryKey: ["visas"],
//       });

//       await queryClient.invalidateQueries({
//         queryKey: ["tickets"],
//       });

//       await Swal.fire({
//         icon: "success",
//         title: "تم حذف المعتمر",
//         text: "تم حذف المعتمر بنجاح.",
//         confirmButtonText: "حسناً",
//         confirmButtonColor: "#2563eb",
//         customClass: {
//           popup: "rounded-3xl",
//           confirmButton: "rounded-xl px-6 py-2.5",
//         },
//       });
//     } catch (error) {
//       console.error("DELETE CUSTOMER ERROR:", error);

//       const data = error?.response?.data;

//       await Swal.fire({
//         icon: "error",
//         title: "تعذر حذف المعتمر",
//         text:
//           data?.message ||
//           data?.error ||
//           error?.message ||
//           "حدث خطأ أثناء حذف المعتمر.",
//         confirmButtonText: "حسناً",
//         confirmButtonColor: "#ef4444",
//         customClass: {
//           popup: "rounded-3xl",
//           confirmButton: "rounded-xl px-6 py-2.5",
//         },
//       });
//     } finally {
//       setDeletingCustomerId(null);
//     }
//   };

//   /* ==========================================================
//      EXPORT EXCEL
//   ========================================================== */

//   const exportCustomers = () => {
//     if (!filteredAndSortedCustomers.length) {
//       return;
//     }

//     const rows = filteredAndSortedCustomers.map((item) => {
//       const customer = item?.customer || {};

//       const hotel = item?.hotel || null;

//       const room = item?.room || null;

//       /*
//        * DIRECT CUSTOMER NAME FIELDS
//        */

//       const arabicFirstName =
//         customer?.arFirstName || "";

//       const arabicLastName =
//         customer?.arLastName || "";

//       const frenchFirstName =
//         customer?.frFirstName || "";

//       const frenchLastName =
//         customer?.frLastName || "";

//       const {
//         sourceName,
//         sourcePhone,
//         accountPhone,
//       } = getCustomerAccountData(customer);

//       const responsibleName =
//         getCustomerResponsibleName(customer);

//       const notes = normalizeCustomerNotes(customer);

//       const passport = customer?.passportId;

//       const passportNumber = passport?.number || "-";

//       const passportPending =
//         !passport ||
//         !String(passport?.number || "").trim() ||
//         !passport?.image;

//       return {
//         "الاسم الشخصي بالعربية":
//           arabicFirstName || "-",

//         "اسم العائلة بالعربية":
//           arabicLastName || "-",

//         "الاسم الشخصي بالفرنسية":
//           frenchFirstName || "-",

//         "اسم العائلة بالفرنسية":
//           frenchLastName || "-",

//         "رقم الجواز": passportPending
//           ? "في انتظار الجواز"
//           : passportNumber,

//         "تاريخ انتهاء الجواز":
//           formatCustomerDate(passport?.expiryDate),

//         "العميل - الهاتف":
//           `${sourceName || "-"} | ${sourcePhone || "-"
//           }`,

//         "الحساب - الرقم":
//           `${responsibleName} | ${accountPhone || "-"
//           }`,

//         "سعة الغرفة":
//           getCustomerRoomCapacity(room),

//         العلاقة:
//           getCustomerRoomRelation(room),

//         الفندق:
//           getCustomerHotelName(hotel),

//         الملاحظات:
//           notes.length > 0
//             ? notes.join(" | ")
//             : "-",

//         التأشيرة:
//           customer?.visaRequired === false
//             ? "غير مطلوبة"
//             : customer?.visaId?.image
//               ? "تم إصدار التأشيرة"
//               : "في انتظار التأشيرة",

//         التذكرة:
//           customer?.ticketRequired === false
//             ? "غير مطلوبة"
//             : customer?.ticketId?.image
//               ? "تم إصدار التذكرة"
//               : "في انتظار التذكرة",

//         التأكيد: customer?.confirmed
//           ? "مؤكد"
//           : "بانتظار التأكيد",
//       };
//     });

//     const worksheet =
//       XLSX.utils.json_to_sheet(rows);

//     const workbook =
//       XLSX.utils.book_new();

//     XLSX.utils.book_append_sheet(
//       workbook,
//       worksheet,
//       "المعتمرون",
//     );

//     worksheet["!sheetViews"] = [
//       {
//         rightToLeft: true,
//       },
//     ];

//     worksheet["!cols"] = [
//       { wch: 25 },
//       { wch: 25 },
//       { wch: 25 },
//       { wch: 25 },
//       { wch: 22 },
//       { wch: 22 },
//       { wch: 32 },
//       { wch: 32 },
//       { wch: 16 },
//       { wch: 18 },
//       { wch: 28 },
//       { wch: 40 },
//       { wch: 24 },
//       { wch: 24 },
//       { wch: 20 },
//     ];

//     worksheet["!freeze"] = {
//       xSplit: 0,
//       ySplit: 1,
//     };

//     worksheet["!autofilter"] = {
//       ref: worksheet["!ref"],
//     };

//     XLSX.writeFile(
//       workbook,
//       `customers-${new Date()
//         .toISOString()
//         .slice(0, 10)}.xlsx`,
//     );
//   };

//   /* ==========================================================
//      EMPTY ORIGINAL DATA
//   ========================================================== */

//   if (!customers.length) {
//     return (
//       <div
//         dir="rtl"
//         className="
//           flex
//           flex-col
//           items-center
//           justify-center
//           rounded-3xl
//           border
//           border-dashed
//           border-slate-200
//           bg-white
//           px-6
//           py-16
//           text-center
//           shadow-sm
//         "
//       >
//         <div
//           className="
//             flex
//             h-16
//             w-16
//             items-center
//             justify-center
//             rounded-2xl
//             bg-slate-50
//             text-slate-300
//           "
//         >
//           <UserRound size={30} />
//         </div>

//         <h3 className="mt-4 text-base font-bold text-slate-700">
//           لا يوجد معتمرون
//         </h3>

//         <p className="mt-1 text-sm text-slate-400">
//           لا توجد بيانات معتمرين لعرضها في الجدول.
//         </p>
//       </div>
//     );
//   }

//   /* ==========================================================
//      RETURN
//   ========================================================== */

//   return (
//     <>
//       <div
//         dir="rtl"
//         className="
//           overflow-hidden
//           rounded-3xl
//           border
//           border-slate-200
//           bg-white
//           shadow-[0_10px_35px_rgba(15,23,42,0.06)]
//         "
//       >
//         {/* ====================================================
//             TOOLBAR
//         ==================================================== */}

//         <div
//           className="
//             flex
//             flex-col
//             gap-4
//             border-b
//             border-slate-200
//             bg-white
//             px-5
//             py-4
//             lg:flex-row
//             lg:items-center
//             lg:justify-between
//           "
//         >
//           {/* LEFT */}

//           <div className="flex items-center gap-3">
//             <div
//               className="
//                 flex
//                 h-10
//                 w-10
//                 shrink-0
//                 items-center
//                 justify-center
//                 rounded-xl
//                 bg-blue-50
//                 text-blue-600
//               "
//             >
//               <Users className="h-5 w-5" />
//             </div>

//             <div>
//               <h2 className="text-base font-bold text-slate-800">
//                 قائمة المعتمرين
//               </h2>

//               <p className="mt-0.5 text-xs font-medium text-slate-400">
//                 جميع بيانات المعتمرين والوثائق والإقامة
//               </p>
//             </div>
//           </div>

//           {/* RIGHT */}

//           <div className="flex flex-wrap items-center gap-2">
//             {/* SELECT ALL */}

//             {selectableCustomerIds.length > 0 && (
//               <button
//                 type="button"
//                 onClick={handleSelectAll}
//                 className="
//                   inline-flex
//                   items-center
//                   gap-2
//                   rounded-xl
//                   border
//                   border-slate-200
//                   bg-white
//                   px-4
//                   py-2.5
//                   text-xs
//                   font-bold
//                   text-slate-600
//                   transition
//                   hover:border-blue-200
//                   hover:bg-blue-50
//                   hover:text-blue-600
//                   active:scale-[0.98]
//                 "
//               >
//                 <span
//                   className={`
//                     flex
//                     h-5
//                     w-5
//                     items-center
//                     justify-center
//                     rounded-md
//                     border
//                     ${allVisibleSelected
//                       ? "border-blue-600 bg-blue-600 text-white"
//                       : "border-slate-300 bg-white"
//                     }
//                   `}
//                 >
//                   {allVisibleSelected && (
//                     <Check
//                       size={13}
//                       strokeWidth={3}
//                     />
//                   )}
//                 </span>

//                 <span>
//                   {allVisibleSelected
//                     ? "إلغاء تحديد الكل"
//                     : "تحديد الكل"}
//                 </span>
//               </button>
//             )}

//             {/* SELECTED COUNT */}

//             {selectedCount > 0 && (
//               <button
//                 type="button"
//                 onClick={onClearSelection}
//                 className="
//                   inline-flex
//                   items-center
//                   gap-1.5
//                   rounded-xl
//                   bg-blue-50
//                   px-3
//                   py-2.5
//                   text-xs
//                   font-bold
//                   text-blue-600
//                   transition
//                   hover:bg-blue-100
//                 "
//                 title="إلغاء التحديد"
//               >
//                 {selectedCount} محدد
//               </button>
//             )}

//             {/* FILTER COUNT */}

//             {activeFilterCount > 0 && (
//               <div
//                 className="
//                   inline-flex
//                   items-center
//                   gap-2
//                   rounded-xl
//                   border
//                   border-amber-200
//                   bg-amber-50
//                   px-3
//                   py-2.5
//                   text-xs
//                   font-bold
//                   text-amber-700
//                 "
//               >
//                 <span>
//                   {activeFilterCount} فلتر نشط
//                 </span>
//               </div>
//             )}

//             {/* SORT STATUS */}

//             {hasActiveSort && (
//               <div
//                 className="
//                   inline-flex
//                   items-center
//                   gap-2
//                   rounded-xl
//                   border
//                   border-blue-200
//                   bg-blue-50
//                   px-3
//                   py-2.5
//                   text-xs
//                   font-bold
//                   text-blue-700
//                 "
//               >
//                 {sortConfig.direction === "asc" ? (
//                   <ArrowUp size={14} />
//                 ) : (
//                   <ArrowDown size={14} />
//                 )}

//                 <span>ترتيب نشط</span>
//               </div>
//             )}

//             {/* CLEAR SORT */}

//             {hasActiveSort && (
//               <button
//                 type="button"
//                 onClick={clearSort}
//                 className="
//                   inline-flex
//                   items-center
//                   gap-2
//                   rounded-xl
//                   border
//                   border-slate-200
//                   bg-white
//                   px-3
//                   py-2.5
//                   text-xs
//                   font-bold
//                   text-slate-600
//                   transition
//                   hover:border-blue-200
//                   hover:bg-blue-50
//                   hover:text-blue-600
//                 "
//                 title="إلغاء الترتيب"
//               >
//                 <X size={14} />
//                 إلغاء الترتيب
//               </button>
//             )}

//             {/* CLEAR FILTERS */}

//             {activeFilterCount > 0 && (
//               <button
//                 type="button"
//                 onClick={clearAllFilters}
//                 className="
//                   inline-flex
//                   items-center
//                   gap-2
//                   rounded-xl
//                   border
//                   border-slate-200
//                   bg-white
//                   px-3
//                   py-2.5
//                   text-xs
//                   font-bold
//                   text-slate-600
//                   transition
//                   hover:border-red-200
//                   hover:bg-red-50
//                   hover:text-red-600
//                 "
//                 title="مسح جميع الفلاتر"
//               >
//                 <X size={14} />
//                 مسح الفلاتر
//               </button>
//             )}

//             {/* RESET EVERYTHING */}

//             {hasTableState && (
//               <button
//                 type="button"
//                 onClick={resetTable}
//                 className="
//                   inline-flex
//                   items-center
//                   gap-2
//                   rounded-xl
//                   bg-slate-800
//                   px-4
//                   py-2.5
//                   text-xs
//                   font-bold
//                   text-white
//                   shadow-sm
//                   transition
//                   hover:bg-slate-900
//                   active:scale-[0.98]
//                 "
//                 title="إلغاء الترتيب ومسح جميع الفلاتر"
//               >
//                 <RotateCcw size={14} />
//                 إعادة ضبط الكل
//               </button>
//             )}

//             {/* COUNT */}

//             <div
//               className="
//                 hidden
//                 items-center
//                 gap-2
//                 rounded-xl
//                 border
//                 border-slate-200
//                 bg-slate-50
//                 px-4
//                 py-2.5
//                 sm:flex
//               "
//             >
//               <Users className="h-4 w-4 text-slate-400" />

//               <span className="text-sm font-semibold text-slate-600">
//                 {filteredAndSortedCustomers.length} /{" "}
//                 {customers.length} معتمر
//               </span>
//             </div>

//             {/* EXPORT */}

//             <button
//               type="button"
//               onClick={exportCustomers}
//               disabled={
//                 filteredAndSortedCustomers.length === 0
//               }
//               className="
//                 inline-flex
//                 items-center
//                 gap-2
//                 rounded-xl
//                 bg-emerald-600
//                 px-4
//                 py-2.5
//                 text-xs
//                 font-bold
//                 text-white
//                 shadow-sm
//                 transition-all
//                 duration-200
//                 hover:bg-emerald-700
//                 hover:shadow-md
//                 active:scale-[0.98]
//                 disabled:cursor-not-allowed
//                 disabled:opacity-40
//               "
//             >
//               <Download className="h-4 w-4" />

//               <span>تصدير Excel</span>
//             </button>
//           </div>
//         </div>

//         {/* ====================================================
//             TABLE
//         ==================================================== */}

//         <div className="overflow-x-auto">
//           <table className="w-full min-w-[2200px] border-collapse">
//             <thead>
//               <tr
//                 className="
//                   border-b
//                   border-slate-200
//                   bg-slate-100
//                 "
//               >
//                 {/* SELECT */}

//                 <th
//                   className="
//                     sticky
//                     right-0
//                     z-20
//                     w-[55px]
//                     border-l
//                     border-slate-200
//                     bg-slate-100
//                     px-2
//                     py-3
//                     text-center
//                   "
//                 >
//                   <button
//                     type="button"
//                     onClick={handleSelectAll}
//                     disabled={
//                       selectableCustomerIds.length === 0
//                     }
//                     className="
//                       mx-auto
//                       flex
//                       h-7
//                       w-7
//                       items-center
//                       justify-center
//                       rounded-lg
//                       transition
//                       disabled:cursor-not-allowed
//                       disabled:opacity-40
//                     "
//                     title={
//                       allVisibleSelected
//                         ? "إلغاء تحديد الكل"
//                         : "تحديد الكل"
//                     }
//                   >
//                     <span
//                       className={`
//                         flex
//                         h-5
//                         w-5
//                         items-center
//                         justify-center
//                         rounded-md
//                         border
//                         ${allVisibleSelected
//                           ? "border-blue-600 bg-blue-600 text-white"
//                           : "border-slate-300 bg-white"
//                         }
//                       `}
//                     >
//                       {allVisibleSelected && (
//                         <Check
//                           size={13}
//                           strokeWidth={3}
//                         />
//                       )}
//                     </span>
//                   </button>
//                 </th>

//                 {/* ARABIC FIRST NAME */}

//                 <FilterableHeader
//                   label="الاسم الشخصي بالعربية"
//                   filterKey="arabicFirstName"
//                   filterValue={
//                     columnFilters.arabicFirstName
//                   }
//                   onFilterChange={setColumnFilter}
//                   onSort={toggleSort}
//                   sortConfig={sortConfig}
//                   className="min-w-[170px]"
//                 />

//                 {/* ARABIC LAST NAME */}

//                 <FilterableHeader
//                   label="اسم العائلة بالعربية"
//                   filterKey="arabicLastName"
//                   filterValue={
//                     columnFilters.arabicLastName
//                   }
//                   onFilterChange={setColumnFilter}
//                   onSort={toggleSort}
//                   sortConfig={sortConfig}
//                   className="min-w-[170px]"
//                 />

//                 {/* FRENCH FIRST NAME */}

//                 <FilterableHeader
//                   label="الاسم الشخصي بالفرنسية"
//                   filterKey="frenchFirstName"
//                   filterValue={
//                     columnFilters.frenchFirstName
//                   }
//                   onFilterChange={setColumnFilter}
//                   onSort={toggleSort}
//                   sortConfig={sortConfig}
//                   className="min-w-[180px]"
//                 />

//                 {/* FRENCH LAST NAME */}

//                 <FilterableHeader
//                   label="اسم العائلة بالفرنسية"
//                   filterKey="frenchLastName"
//                   filterValue={
//                     columnFilters.frenchLastName
//                   }
//                   onFilterChange={setColumnFilter}
//                   onSort={toggleSort}
//                   sortConfig={sortConfig}
//                   className="min-w-[180px]"
//                 />

//                 {/* PASSPORT */}

//                 <FilterableHeader
//                   label="رقم الجواز"
//                   filterKey="passport"
//                   filterValue={columnFilters.passport}
//                   onFilterChange={setColumnFilter}
//                   onSort={toggleSort}
//                   sortConfig={sortConfig}
//                   className="min-w-[180px]"
//                 />

//                 {/* PASSPORT EXPIRY */}

//                 <FilterableHeader
//                   label="تاريخ انتهاء الجواز"
//                   filterKey="passportExpiry"
//                   filterValue={
//                     columnFilters.passportExpiry
//                   }
//                   onFilterChange={setColumnFilter}
//                   onSort={toggleSort}
//                   sortConfig={sortConfig}
//                   align="center"
//                   className="min-w-[150px]"
//                 />

//                 {/* CLIENT */}

//                 <FilterableHeader
//                   label="العميل"
//                   filterKey="client"
//                   filterValue={columnFilters.client}
//                   onFilterChange={setColumnFilter}
//                   onSort={toggleSort}
//                   sortConfig={sortConfig}
//                   className="min-w-[230px]"
//                 />

//                 {/* ACCOUNT */}

//                 <FilterableHeader
//                   label="الحساب"
//                   filterKey="account"
//                   filterValue={columnFilters.account}
//                   onFilterChange={setColumnFilter}
//                   onSort={toggleSort}
//                   sortConfig={sortConfig}
//                   className="min-w-[240px]"
//                 />

//                 {/* ROOM CAPACITY */}

//                 <FilterableHeader
//                   label="سعة الغرفة"
//                   filterKey="roomCapacity"
//                   filterValue={
//                     columnFilters.roomCapacity
//                   }
//                   onFilterChange={setColumnFilter}
//                   onSort={toggleSort}
//                   sortConfig={sortConfig}
//                   align="center"
//                   className="min-w-[110px]"
//                 />

//                 {/* RELATION */}

//                 <FilterableHeader
//                   label="العلاقة"
//                   filterKey="relation"
//                   filterValue={columnFilters.relation}
//                   onFilterChange={setColumnFilter}
//                   onSort={toggleSort}
//                   sortConfig={sortConfig}
//                   align="center"
//                   className="min-w-[120px]"
//                 />

//                 {/* HOTEL */}

//                 <FilterableHeader
//                   label="الفندق"
//                   filterKey="hotel"
//                   filterValue={columnFilters.hotel}
//                   onFilterChange={setColumnFilter}
//                   onSort={toggleSort}
//                   sortConfig={sortConfig}
//                   className="min-w-[200px]"
//                 />

//                 {/* NOTES */}

//                 <FilterableHeader
//                   label="الملاحظات"
//                   filterKey="notes"
//                   filterValue={columnFilters.notes}
//                   onFilterChange={setColumnFilter}
//                   onSort={toggleSort}
//                   sortConfig={sortConfig}
//                   className="min-w-[250px]"
//                 />

//                 {/* VISA */}

//                 <FilterableHeader
//                   label="التأشيرة"
//                   filterKey="visa"
//                   filterValue={columnFilters.visa}
//                   onFilterChange={setColumnFilter}
//                   onSort={toggleSort}
//                   sortConfig={sortConfig}
//                   align="center"
//                   className="min-w-[180px]"
//                   filterType="select"
//                   options={[
//                     {
//                       value: "غير مطلوبة",
//                       label: "غير مطلوبة",
//                     },
//                     {
//                       value: "تم إصدار التأشيرة",
//                       label: "تم إصدار التأشيرة",
//                     },
//                     {
//                       value: "في انتظار التأشيرة",
//                       label: "في انتظار التأشيرة",
//                     },
//                   ]}
//                 />

//                 {/* TICKET */}

//                 <FilterableHeader
//                   label="التذكرة"
//                   filterKey="ticket"
//                   filterValue={columnFilters.ticket}
//                   onFilterChange={setColumnFilter}
//                   onSort={toggleSort}
//                   sortConfig={sortConfig}
//                   align="center"
//                   className="min-w-[180px]"
//                   filterType="select"
//                   options={[
//                     {
//                       value: "غير مطلوبة",
//                       label: "غير مطلوبة",
//                     },
//                     {
//                       value: "تم إصدار التذكرة",
//                       label: "تم إصدار التذكرة",
//                     },
//                     {
//                       value: "في انتظار التذكرة",
//                       label: "في انتظار التذكرة",
//                     },
//                   ]}
//                 />

//                 {/* ACTIONS */}

//                 <th
//                   className="
//                     min-w-[210px]
//                     border-l
//                     border-slate-200
//                     px-4
//                     py-3
//                     text-center
//                     text-xs
//                     font-bold
//                     text-slate-600
//                   "
//                 >
//                   <div className="flex flex-col items-center gap-2">
//                     <span>الإجراءات</span>

//                     <div
//                       className="
//                         h-8
//                         w-full
//                         rounded-lg
//                         border
//                         border-transparent
//                       "
//                     />
//                   </div>
//                 </th>
//               </tr>
//             </thead>

//             <tbody>
//               {filteredAndSortedCustomers.length === 0 ? (
//                 <tr>
//                   <td
//                     colSpan={16}
//                     className="px-6 py-16 text-center"
//                   >
//                     <div className="flex flex-col items-center">
//                       <div
//                         className="
//                           flex
//                           h-14
//                           w-14
//                           items-center
//                           justify-center
//                           rounded-2xl
//                           bg-slate-100
//                           text-slate-400
//                         "
//                       >
//                         <Users size={26} />
//                       </div>

//                       <p className="mt-4 text-sm font-bold text-slate-600">
//                         لا توجد نتائج
//                       </p>

//                       <p className="mt-1 text-xs text-slate-400">
//                         لم يتم العثور على معتمرين مطابقين
//                         للفلاتر الحالية.
//                       </p>

//                       {hasTableState && (
//                         <button
//                           type="button"
//                           onClick={resetTable}
//                           className="
//                             mt-4
//                             inline-flex
//                             items-center
//                             gap-2
//                             rounded-xl
//                             bg-blue-50
//                             px-4
//                             py-2
//                             text-xs
//                             font-bold
//                             text-blue-600
//                             transition
//                             hover:bg-blue-100
//                           "
//                         >
//                           <RotateCcw size={14} />
//                           إعادة ضبط الفلاتر والترتيب
//                         </button>
//                       )}
//                     </div>
//                   </td>
//                 </tr>
//               ) : (
//                 filteredAndSortedCustomers.map(
//                   (item, index) => {
//                     const customer =
//                       item?.customer || {};

//                     const hotel = item?.hotel || null;

//                     const room = item?.room || null;

//                     const roomStyle =
//                       getRoomColors(room);

//                     /*
//                      * DIRECT CUSTOMER NAME FIELDS
//                      */

//                     const arabicFirstName =
//                       customer?.arFirstName || "";

//                     const arabicLastName =
//                       customer?.arLastName || "";

//                     const frenchFirstName =
//                       customer?.frFirstName || "";

//                     const frenchLastName =
//                       customer?.frLastName || "";

//                     const passport =
//                       customer?.passportId;

//                     const passportComplete =
//                       !!passport &&
//                       !!String(
//                         passport?.number || "",
//                       ).trim() &&
//                       !!passport?.image;

//                     const passportNumber =
//                       passport?.number || "";

//                     const passportExpiry =
//                       formatCustomerDate(
//                         passport?.expiryDate,
//                       );

//                     const {
//                       sourceName,
//                       sourcePhone,
//                       accountPhone,
//                     } =
//                       getCustomerAccountData(
//                         customer,
//                       );

//                     const responsibleName =
//                       getCustomerResponsibleName(
//                         customer,
//                       );

//                     const roomCapacity =
//                       getCustomerRoomCapacity(room);

//                     const roomRelation =
//                       getCustomerRoomRelation(room);

//                     const hotelName =
//                       getCustomerHotelName(hotel);

//                     const notes =
//                       normalizeCustomerNotes(
//                         customer,
//                       );

//                     const {
//                       canUpdateCustomer,
//                       canDeleteCustomer,
//                     } =
//                       getCustomerPermissions(
//                         customer,
//                       );

//                     const canSelect =
//                       hasPermission?.(
//                         "customers.update",
//                       ) ||
//                       hasPermission?.(
//                         "customers.delete",
//                       );

//                     const customerId =
//                       customer?._id
//                         ? String(customer._id)
//                         : "";

//                     const isSelectable =
//                       customerId !== "" &&
//                       selectableSet.has(
//                         customerId,
//                       );

//                     const isSelected =
//                       selectedSet.has(customerId);

//                     const isDeleting =
//                       deletingCustomerId ===
//                       customerId;

//                     const visa =
//                       customer?.visaId;

//                     const ticket =
//                       customer?.ticketId;

//                     const roomId =
//                       getCustomerRoomId(room);

//                     const roomKey = roomId
//                       ? String(roomId)
//                       : "";

//                     const roomStat = roomKey
//                       ? roomStats.get(roomKey)
//                       : null;

//                     const tripId =
//                       customer?.tripId?._id ||
//                       customer?.tripId ||
//                       "";

//                     const isLastCustomerInRoom =
//                       roomKey !== "" &&
//                       lastCustomerIndexByRoom.get(
//                         roomKey,
//                       ) === index;

//                     const emptySlots =
//                       showAddRoomRows &&
//                         isLastCustomerInRoom &&
//                         roomStat?.capacity > 0
//                         ? Math.max(
//                           roomStat.capacity -
//                           roomStat.occupied,
//                           0,
//                         )
//                         : 0;

//                     return (
//                       <FragmentWithAddRow
//                         key={
//                           customer?._id ||
//                           `${roomKey}-${index}`
//                         }
//                         customer={customer}
//                         hotel={hotel}
//                         room={room}
//                         roomStyle={roomStyle}
//                         arabicFirstName={
//                           arabicFirstName
//                         }
//                         arabicLastName={
//                           arabicLastName
//                         }
//                         frenchFirstName={
//                           frenchFirstName
//                         }
//                         frenchLastName={
//                           frenchLastName
//                         }
//                         passportComplete={
//                           passportComplete
//                         }
//                         passportNumber={
//                           passportNumber
//                         }
//                         passportExpiry={
//                           passportExpiry
//                         }
//                         sourceName={sourceName}
//                         sourcePhone={sourcePhone}
//                         responsibleName={
//                           responsibleName
//                         }
//                         accountPhone={
//                           accountPhone
//                         }
//                         roomCapacity={
//                           roomCapacity
//                         }
//                         roomRelation={
//                           roomRelation
//                         }
//                         hotelName={hotelName}
//                         notes={notes}
//                         canUpdateCustomer={
//                           canUpdateCustomer
//                         }
//                         canDeleteCustomer={
//                           canDeleteCustomer
//                         }
//                         canSelect={canSelect}
//                         isSelectable={
//                           isSelectable
//                         }
//                         isSelected={isSelected}
//                         isDeleting={isDeleting}
//                         visa={visa}
//                         ticket={ticket}
//                         handleToggleSelect={
//                           handleToggleSelect
//                         }
//                         openEdit={openEdit}
//                         openInfo={openInfo}
//                         openTripRoom={
//                           openTripRoom
//                         }
//                         deleteCustomer={
//                           deleteCustomer
//                         }
//                         openPreview={openPreview}
//                         emptySlots={emptySlots}
//                         canCreateCustomer={
//                           canCreateCustomer
//                         }
//                         openAddCustomer={
//                           openAddCustomer
//                         }
//                         tripId={tripId}
//                         roomKey={roomKey}
//                         loadingInfoCustomerId={
//                           loadingInfoCustomerId
//                         }
//                       />
//                     );
//                   },
//                 )
//               )}
//             </tbody>
//           </table>
//         </div>

//         {/* ====================================================
//             FOOTER
//         ==================================================== */}

//         <div
//           className="
//             flex
//             flex-col
//             gap-2
//             border-t
//             border-slate-200
//             bg-slate-50
//             px-5
//             py-3
//             sm:flex-row
//             sm:items-center
//             sm:justify-between
//           "
//         >
//           <div className="flex items-center gap-2">
//             <Users className="h-4 w-4 text-slate-400" />

//             <span className="text-xs font-semibold text-slate-500">
//               المعروض من إجمالي المعتمرين
//             </span>
//           </div>

//           <div className="flex items-center gap-3">
//             {activeFilterCount > 0 && (
//               <span className="text-xs font-semibold text-amber-600">
//                 {activeFilterCount} فلتر نشط
//               </span>
//             )}

//             {hasActiveSort && (
//               <span className="flex items-center gap-1 text-xs font-semibold text-blue-600">
//                 {sortConfig.direction === "asc" ? (
//                   <ArrowUp size={13} />
//                 ) : (
//                   <ArrowDown size={13} />
//                 )}
//                 ترتيب نشط
//               </span>
//             )}

//             <span className="text-xs font-bold text-blue-600">
//               {filteredAndSortedCustomers.length} /{" "}
//               {customers.length} معتمر
//             </span>
//           </div>
//         </div>
//       </div>

//       {/* ======================================================
//           EDIT CUSTOMER MODAL
//       ====================================================== */}

//       {showEditModal &&
//         activeCustomer &&
//         getCustomerPermissions(activeCustomer)
//           .canUpdateCustomer && (
//           <CustomerModal
//             tripId={
//               activeCustomer?.tripId?._id ||
//               activeCustomer?.tripId ||
//               ""
//             }
//             room={activeCustomerRoom}
//             customer={activeCustomer}
//             close={closeEditModal}
//           />
//         )}

//       {/* ======================================================
//           ADD CUSTOMER MODAL
//       ====================================================== */}

//       {addCustomerRoom && (
//         <CustomerModal
//           tripId={addCustomerRoom.tripId}
//           room={addCustomerRoom.room}
//           customer={null}
//           close={closeAddCustomer}
//         />
//       )}

//       {/* ======================================================
//           INFO MODAL
//       ====================================================== */}

//       {showInfoModal && activeCustomer && (
//         <CustomerInfoModal
//           customer={activeCustomer}
//           close={closeInfoModal}
//         />
//       )}

//       {/* ======================================================
//           TRIP / ROOM MODAL
//       ====================================================== */}

//       {showTripRoomModal &&
//         activeCustomer &&
//         getCustomerPermissions(activeCustomer)
//           .canUpdateCustomer && (
//           <CustomerTripRoomModal
//             customer={activeCustomer}
//             close={closeTripRoomModal}
//           />
//         )}

//       {/* ======================================================
//           DOCUMENT PREVIEW
//       ====================================================== */}

//       <DocumentPreview
//         preview={preview}
//         onClose={closePreview}
//       />
//     </>
//   );
// }

// /* ============================================================
//    CUSTOMER TABLE ROW + OPTIONAL ADD-CUSTOMER ROWS
// ============================================================ */

// function FragmentWithAddRow({
//   customer,
//   hotel,
//   room,
//   roomStyle,
//   arabicFirstName,
//   arabicLastName,
//   frenchFirstName,
//   frenchLastName,
//   passportComplete,
//   passportNumber,
//   passportExpiry,
//   sourceName,
//   sourcePhone,
//   responsibleName,
//   accountPhone,
//   roomCapacity,
//   roomRelation,
//   hotelName,
//   notes,
//   canUpdateCustomer,
//   canDeleteCustomer,
//   canSelect,
//   isSelectable,
//   isSelected,
//   isDeleting,
//   visa,
//   ticket,
//   handleToggleSelect,
//   openEdit,
//   openInfo,
//   openTripRoom,
//   deleteCustomer,
//   openPreview,
//   emptySlots,
//   canCreateCustomer,
//   openAddCustomer,
//   tripId,
//   roomKey,
//   loadingInfoCustomerId,
// }) {
//   const customerId = customer?._id
//     ? String(customer._id)
//     : "";

//   const isLoadingInfo =
//     loadingInfoCustomerId === customerId;

//   return (
//     <>
//       {/* ======================================================
//           CUSTOMER ROW
//       ====================================================== */}

//       <tr
//         className={`
//           group
//           border-b
//           ${roomStyle.border}
//           transition-colors
//           duration-150
//           ${roomStyle.row}
//           ${isSelected
//             ? "ring-1 ring-inset ring-blue-300"
//             : ""
//           }
//         `}
//       >
//         {/* SELECT */}

//         <td
//           className={`
//             sticky
//             right-0
//             z-[5]
//             border-l
//             ${roomStyle.border}
//             px-2
//             py-2
//             text-center
//             ${roomStyle.sticky}
//           `}
//         >
//           {canSelect && (
//             <button
//               type="button"
//               onClick={() =>
//                 handleToggleSelect(customer)
//               }
//               disabled={!isSelectable}
//               className="
//                 mx-auto
//                 flex
//                 h-8
//                 w-8
//                 items-center
//                 justify-center
//                 rounded-lg
//                 transition
//                 active:scale-95
//                 disabled:cursor-not-allowed
//                 disabled:opacity-40
//               "
//               title={
//                 !isSelectable
//                   ? "لا يمكن تحديد هذا المعتمر"
//                   : isSelected
//                     ? "إلغاء تحديد المعتمر"
//                     : "تحديد المعتمر"
//               }
//             >
//               <span
//                 className={`
//                   flex
//                   h-5
//                   w-5
//                   items-center
//                   justify-center
//                   rounded-md
//                   border
//                   transition
//                   ${isSelected
//                     ? "border-blue-600 bg-blue-600 text-white"
//                     : "border-slate-300 bg-white text-transparent hover:border-blue-400"
//                   }
//                 `}
//               >
//                 <Check
//                   size={13}
//                   strokeWidth={3}
//                 />
//               </span>
//             </button>
//           )}
//         </td>

//         {/* ARABIC FIRST NAME */}

//         <td
//           className={`px-4 py-2 ${roomStyle.sticky}`}
//         >
//           <span
//             className="block truncate text-xs font-bold text-slate-900"
//             title={arabicFirstName || "-"}
//           >
//             {arabicFirstName || "-"}
//           </span>
//         </td>

//         {/* ARABIC LAST NAME */}

//         <td className="px-4 py-2">
//           <span
//             className="block truncate text-xs font-bold text-slate-900"
//             title={arabicLastName || "-"}
//           >
//             {arabicLastName || "-"}
//           </span>
//         </td>

//         {/* FRENCH FIRST NAME */}

//         <td className="px-4 py-2">
//           <span
//             dir="ltr"
//             className="block truncate text-xs font-semibold text-slate-700"
//             title={frenchFirstName || "-"}
//           >
//             {frenchFirstName || "-"}
//           </span>
//         </td>

//         {/* FRENCH LAST NAME */}

//         <td className="px-4 py-2">
//           <span
//             dir="ltr"
//             className="block truncate text-xs font-semibold text-slate-700"
//             title={frenchLastName || "-"}
//           >
//             {frenchLastName || "-"}
//           </span>
//         </td>

//         {/* PASSPORT */}

//         <td className="px-4 py-2">
//           {passportComplete ? (
//             <span
//               className="
//                 whitespace-nowrap
//                 text-xs
//                 font-semibold
//                 tracking-wide
//                 text-slate-700
//               "
//             >
//               {passportNumber}
//             </span>
//           ) : (
//             <span
//               className="
//                 whitespace-nowrap
//                 text-xs
//                 font-bold
//                 text-red-600
//               "
//             >
//               في انتظار الجواز
//             </span>
//           )}
//         </td>

//         {/* PASSPORT EXPIRY */}

//         <td className="px-4 py-2 text-center">
//           <span
//             className="
//               whitespace-nowrap
//               text-xs
//               font-medium
//               text-slate-600
//             "
//           >
//             {passportExpiry}
//           </span>
//         </td>

//         {/* CLIENT */}

//         <td className="px-4 py-2">
//           <div
//             className="
//               min-w-0
//               whitespace-nowrap
//               text-xs
//             "
//           >
//             <span className="font-bold text-slate-800">
//               {sourceName || "-"}
//             </span>

//             {sourcePhone && (
//               <>
//                 <span className="mx-1.5 text-slate-300">
//                   |
//                 </span>

//                 <span className="font-medium text-slate-500">
//                   {sourcePhone}
//                 </span>
//               </>
//             )}
//           </div>
//         </td>

//         {/* ACCOUNT */}

//         <td className="px-4 py-2">
//           <div
//             className="
//               min-w-0
//               whitespace-nowrap
//               text-xs
//             "
//           >
//             <span className="font-bold text-slate-800">
//               {responsibleName}
//             </span>

//             {accountPhone && (
//               <>
//                 <span className="mx-1.5 text-slate-300">
//                   |
//                 </span>

//                 <span className="font-medium text-slate-500">
//                   {accountPhone}
//                 </span>
//               </>
//             )}
//           </div>
//         </td>

//         {/* ROOM CAPACITY */}

//         <td className="px-4 py-2 text-center">
//           <span
//             className="
//               text-xs
//               font-semibold
//               text-slate-700
//             "
//           >
//             {roomCapacity}
//           </span>
//         </td>

//         {/* ROOM RELATION */}

//         <td className="px-4 py-2 text-center">
//           <span
//             className="
//               whitespace-nowrap
//               text-xs
//               font-semibold
//               text-slate-700
//             "
//           >
//             {roomRelation}
//           </span>
//         </td>

//         {/* HOTEL */}

//         <td className="px-4 py-2">
//           <span
//             className="
//               block
//               truncate
//               text-xs
//               font-bold
//               text-slate-700
//             "
//             title={hotelName}
//           >
//             {hotelName}
//           </span>
//         </td>

//         {/* NOTES */}

//         <td className="px-4 py-2">
//           {notes.length > 0 ? (
//             <div
//               className="
//                 max-w-[300px]
//                 truncate
//                 text-xs
//                 font-medium
//                 text-slate-600
//               "
//               title={notes.join(" | ")}
//             >
//               {notes.join(" | ")}
//             </div>
//           ) : (
//             <span className="text-xs text-slate-400">
//               -
//             </span>
//           )}
//         </td>

//         {/* VISA */}

//         <td className="px-3 py-2 text-center">
//           <div className="mx-auto max-w-[170px]">
//             <DocumentStatus
//               type="visa"
//               label="التأشيرة"
//               required={customer?.visaRequired}
//               image={visa?.image}
//               isSaving={false}
//               onAdd={undefined}
//               onPreview={openPreview}
//               canUpdate={canUpdateCustomer}
//             />
//           </div>
//         </td>

//         {/* TICKET */}

//         <td className="px-3 py-2 text-center">
//           <div className="mx-auto max-w-[170px]">
//             <DocumentStatus
//               type="ticket"
//               label="التذكرة"
//               required={customer?.ticketRequired}
//               image={ticket?.image}
//               isSaving={false}
//               onAdd={undefined}
//               onPreview={openPreview}
//               canUpdate={canUpdateCustomer}
//             />
//           </div>
//         </td>

//         {/* ACTIONS */}

//         <td className="px-3 py-2">
//           <div
//             className="
//               flex
//               items-center
//               justify-center
//               gap-1
//             "
//           >
//             {canUpdateCustomer && (
//               <button
//                 type="button"
//                 onClick={() =>
//                   openEdit(customer, room)
//                 }
//                 title="تعديل البيانات"
//                 className="
//                   flex
//                   h-8
//                   w-8
//                   items-center
//                   justify-center
//                   rounded-lg
//                   text-blue-500
//                   transition
//                   hover:bg-blue-50
//                   hover:text-blue-600
//                   active:scale-95
//                 "
//               >
//                 <Pencil size={15} />
//               </button>
//             )}

//             {/* INFO */}

//             <button
//               type="button"
//               onClick={() =>
//                 openInfo(customer)
//               }
//               disabled={
//                 loadingInfoCustomerId !== null ||
//                 isLoadingInfo
//               }
//               title="عرض المعلومات"
//               className="
//                 flex
//                 h-8
//                 w-8
//                 items-center
//                 justify-center
//                 rounded-lg
//                 text-slate-500
//                 transition
//                 hover:bg-slate-100
//                 hover:text-slate-700
//                 active:scale-95
//                 disabled:cursor-not-allowed
//                 disabled:opacity-50
//               "
//             >
//               {isLoadingInfo ? (
//                 <Loader2
//                   size={16}
//                   className="animate-spin"
//                 />
//               ) : (
//                 <Eye size={16} />
//               )}
//             </button>

//             {canUpdateCustomer && (
//               <button
//                 type="button"
//                 onClick={() =>
//                   openTripRoom(customer)
//                 }
//                 title="تغيير الرحلة / الغرفة"
//                 className="
//                   flex
//                   h-8
//                   w-8
//                   items-center
//                   justify-center
//                   rounded-lg
//                   text-violet-500
//                   transition
//                   hover:bg-violet-50
//                   hover:text-violet-600
//                   active:scale-95
//                 "
//               >
//                 <BedDouble size={16} />
//               </button>
//             )}

//             {canDeleteCustomer && (
//               <button
//                 type="button"
//                 onClick={() =>
//                   deleteCustomer(customer)
//                 }
//                 disabled={isDeleting}
//                 title="حذف المعتمر"
//                 className="
//                   flex
//                   h-8
//                   w-8
//                   items-center
//                   justify-center
//                   rounded-lg
//                   text-red-500
//                   transition
//                   hover:bg-red-50
//                   hover:text-red-600
//                   active:scale-95
//                   disabled:cursor-not-allowed
//                   disabled:opacity-40
//                 "
//               >
//                 {isDeleting ? (
//                   <Loader2
//                     size={15}
//                     className="animate-spin"
//                   />
//                 ) : (
//                   <Trash2 size={15} />
//                 )}
//               </button>
//             )}
//           </div>
//         </td>
//       </tr>

//       {/* ====================================================
//           EMPTY ROOM SLOTS
//       ==================================================== */}

//       {canCreateCustomer &&
//         emptySlots > 0 &&
//         Array.from({
//           length: emptySlots,
//         }).map((_, slotIndex) => (
//           <tr
//             key={`empty-room-${roomKey}-${slotIndex}`}
//             className={`
//               border-b
//               ${roomStyle.border}
//               ${roomStyle.row}
//             `}
//           >
//             {/* SELECT COLUMN */}

//             <td
//               className={`
//                 sticky
//                 right-0
//                 z-[5]
//                 border-l
//                 ${roomStyle.border}
//                 px-2
//                 py-2
//                 ${roomStyle.sticky}
//               `}
//             />

//             {/* EMPTY SLOT */}

//             <td
//               colSpan={14}
//               className="px-4 py-2"
//             >
//               <button
//                 type="button"
//                 onClick={() =>
//                   openAddCustomer(
//                     room,
//                     tripId,
//                   )
//                 }
//                 className="
//                   flex
//                   w-full
//                   items-center
//                   gap-2
//                   rounded-xl
//                   border
//                   border-dashed
//                   border-blue-200
//                   bg-white/70
//                   px-4
//                   py-2.5
//                   text-xs
//                   font-bold
//                   text-blue-600
//                   transition-all
//                   duration-200
//                   hover:border-blue-400
//                   hover:bg-blue-50
//                   hover:text-blue-700
//                   active:scale-[0.995]
//                 "
//               >
//                 <Plus className="h-4 w-4" />

//                 <span>
//                   إضافة معتمر إلى الغرفة
//                 </span>
//               </button>
//             </td>

//             {/* ACTIONS COLUMN */}

//             <td
//               className={`
//                 px-3
//                 py-2
//                 ${roomStyle.sticky}
//               `}
//             />
//           </tr>
//         ))}
//     </>
//   );
// }