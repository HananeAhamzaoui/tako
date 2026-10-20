// import { useEffect, useMemo, useState } from "react";

// import {
//   Building2,
//   BedDouble,
//   Users,
//   Plus,
//   Loader2,
//   Search,
//   Hotel,
//   AlertCircle,
//   X,
// } from "lucide-react";

// import {
//   swalSuccess,
//   swalError,
//   swalWarning,
//   swalInfo,
//   swalConfirm,
// } from "../utils/swal";

// import api from "../api";
// import ReservationModal from "../components/reservations/ReservationModal";
// import HotelReservationTable from "../components/reservations/HotelReservationTable";
// import TripSelect from "../components/TripSelect";
// import HotelModal from "../components/customers/HotelModal";

// // =====================================================
// // BRAND COLORS
// // =====================================================

// const ORANGE = "#D17146";
// const BLUE = "#2E72A8";

// // =====================================================
// // COMPONENT
// // =====================================================

// export default function Reservations() {
//   const user = (() => {
//     try {
//       return JSON.parse(
//         localStorage.getItem("user") || "null",
//       );
//     } catch {
//       return null;
//     }
//   })();

//   const permissions = Array.isArray(
//     user?.permissions,
//   )
//     ? user.permissions
//     : Array.isArray(
//       user?.role?.permissions,
//     )
//       ? user.role.permissions
//       : [];

//   const hasPermission = (key) =>
//     permissions.some((item) =>
//       typeof item === "string"
//         ? item === key
//         : item?.key === key,
//     );

//   const canReadReservations =
//     hasPermission("reservations.read");

//   const canCreateReservations =
//     hasPermission("reservations.create");

//   const canUpdateReservations =
//     hasPermission("reservations.update");

//   const canDeleteReservations =
//     hasPermission("reservations.delete");

//   const canReadTrips =
//     hasPermission("trips.read");

//   const canCreateHotels =
//     hasPermission("hotels.create");

//   // =====================================================
//   // STATE
//   // =====================================================

//   const [tripId, setTripId] =
//     useState(null);

//   const [reservations, setReservations] =
//     useState([]);

//   const [hotels, setHotels] =
//     useState([]);

//   const [loading, setLoading] =
//     useState(false);

//   const [loadingHotels, setLoadingHotels] =
//     useState(false);

//   const [openModal, setOpenModal] =
//     useState(false);

//   const [editingReservation, setEditingReservation] =
//     useState(null);

//   const [hotelModal, setHotelModal] =
//     useState(false);

//   const [search, setSearch] =
//     useState("");

//   const [openHotels, setOpenHotels] =
//     useState({});

//   // =====================================================
//   // HELPERS
//   // =====================================================

//   const getHotelFromItem = (item) =>
//     item?.hotel || item || null;

//   const getHotelId = (item) => {
//     const hotel =
//       getHotelFromItem(item);

//     return hotel?._id || null;
//   };

//   const getReservationHotelId = (
//     reservation,
//   ) =>
//     reservation?.hotel?._id ||
//     reservation?.hotelId?._id ||
//     reservation?.hotelId ||
//     null;

//   // =====================================================
//   // LOAD RESERVATIONS
//   // =====================================================

//   const loadReservations =
//     async () => {
//       if (!canReadReservations) {
//         setReservations([]);
//         return;
//       }

//       if (!tripId) {
//         setReservations([]);
//         return;
//       }

//       try {
//         setLoading(true);

//         const response =
//           await api.get(
//             `/reservations/trip/${tripId}`,
//           );

//         const data = Array.isArray(
//           response.data,
//         )
//           ? response.data
//           : [];

//         setReservations(data);
//       } catch (error) {
//         console.error(
//           "LOAD RESERVATIONS ERROR:",
//           error.response?.data ||
//           error.message,
//         );

//         setReservations([]);

//         await swalError(
//           "خطأ",
//           error.response?.data
//             ?.message ||
//           "تعذر تحميل الحجوزات.",
//         );
//       } finally {
//         setLoading(false);
//       }
//     };

//   // =====================================================
//   // LOAD HOTELS
//   // =====================================================

//   const loadHotels =
//     async () => {
//       if (!tripId) {
//         setHotels([]);
//         setOpenHotels({});
//         return;
//       }

//       try {
//         setLoadingHotels(true);

//         const response =
//           await api.get(
//             `/hotels/trip/${tripId}`,
//           );

//         const data = Array.isArray(
//           response.data,
//         )
//           ? response.data
//           : [];

//         setHotels(data);

//         // Show all hotels in selected trip
//         const openState = {};

//         data.forEach((item) => {
//           const hotelId =
//             getHotelId(item);

//           if (hotelId) {
//             openState[
//               String(hotelId)
//             ] = true;
//           }
//         });

//         setOpenHotels(openState);
//       } catch (error) {
//         console.error(
//           "LOAD TRIP HOTELS ERROR:",
//           error.response?.data ||
//           error.message,
//         );

//         setHotels([]);
//         setOpenHotels({});

//         await swalError(
//           "خطأ",
//           error.response?.data
//             ?.message ||
//           "تعذر تحميل فنادق الرحلة.",
//         );
//       } finally {
//         setLoadingHotels(false);
//       }
//     };

//   // =====================================================
//   // TRIP CHANGE
//   // =====================================================

//   useEffect(() => {
//     setReservations([]);
//     setHotels([]);
//     setSearch("");
//     setOpenHotels({});
//     setHotelModal(false);
//     setOpenModal(false);
//     setEditingReservation(null);

//     if (!tripId) {
//       return;
//     }

//     loadReservations();
//     loadHotels();
//   }, [
//     tripId,
//     canReadReservations,
//   ]);

//   // =====================================================
//   // UPDATE RESERVATION CUSTOMERS LOCALLY
//   // =====================================================

//   const handleReservationCustomersChange = (
//     reservationId,
//     customers,
//   ) => {
//     if (!reservationId) {
//       return;
//     }

//     setReservations(
//       (previous) =>
//         previous.map(
//           (reservation) => {
//             if (
//               String(
//                 reservation?._id,
//               ) !==
//               String(reservationId)
//             ) {
//               return reservation;
//             }

//             return {
//               ...reservation,
//               customers,
//               occupancy:
//                 customers.length,
//             };
//           },
//         ),
//     );
//   };

//   // =====================================================
//   // HOTEL GROUPS
//   // =====================================================

//   const allHotelGroups =
//     useMemo(() => {
//       const map = new Map();

//       // Add every hotel belonging
//       // to the selected trip.
//       hotels.forEach(
//         (hotelData) => {
//           const hotel =
//             getHotelFromItem(
//               hotelData,
//             );

//           if (!hotel?._id) {
//             return;
//           }

//           const id = String(
//             hotel._id,
//           );

//           if (!map.has(id)) {
//             map.set(id, {
//               hotel,
//               tripHotelData:
//                 hotelData,
//               reservations: [],
//             });
//           }
//         },
//       );

//       // Add reservations whose hotel
//       // isn't present in the hotel list.
//       reservations.forEach(
//         (reservation) => {
//           const hotel =
//             reservation?.hotel ||
//             (typeof reservation?.hotelId ===
//               "object"
//               ? reservation.hotelId
//               : null);

//           const hotelId =
//             getReservationHotelId(
//               reservation,
//             );

//           if (!hotelId) {
//             return;
//           }

//           const id =
//             String(hotelId);

//           if (!map.has(id)) {
//             map.set(id, {
//               hotel:
//                 hotel || {
//                   _id: hotelId,
//                   name: "فندق غير معروف",
//                   city: "",
//                   type: "",
//                   note: "",
//                 },
//               tripHotelData: null,
//               reservations: [],
//             });
//           }
//         },
//       );

//       // Attach reservations to
//       // their correct hotel.
//       reservations.forEach(
//         (reservation) => {
//           const hotelId =
//             getReservationHotelId(
//               reservation,
//             );

//           if (!hotelId) {
//             return;
//           }

//           const group = map.get(
//             String(hotelId),
//           );

//           if (group) {
//             group.reservations.push(
//               reservation,
//             );
//           }
//         },
//       );

//       return Array.from(
//         map.values(),
//       ).sort((a, b) => {
//         const reservationsA =
//           a?.reservations?.length ||
//           0;

//         const reservationsB =
//           b?.reservations?.length ||
//           0;

//         if (
//           reservationsA !==
//           reservationsB
//         ) {
//           return (
//             reservationsB -
//             reservationsA
//           );
//         }

//         const nameA = String(
//           a?.hotel?.name || "",
//         ).trim();

//         const nameB = String(
//           b?.hotel?.name || "",
//         ).trim();

//         return nameA.localeCompare(
//           nameB,
//           "ar",
//         );
//       });
//     }, [
//       hotels,
//       reservations,
//     ]);

//   // =====================================================
//   // SEARCH
//   // =====================================================

//   const hotelGroups =
//     useMemo(() => {
//       const query =
//         search.trim().toLowerCase();

//       if (!query) {
//         return allHotelGroups;
//       }

//       return allHotelGroups
//         .map((group) => {
//           const hotel =
//             group.hotel;

//           const hotelReservations =
//             group.reservations;

//           const hotelText = [
//             hotel?.name,
//             hotel?.city,
//             hotel?.type,
//             hotel?.note,
//           ]
//             .filter(Boolean)
//             .join(" ")
//             .toLowerCase();

//           const hotelMatches =
//             hotelText.includes(
//               query,
//             );

//           const matchingReservations =
//             hotelReservations.filter(
//               (reservation) => {
//                 const room =
//                   reservation?.room ||
//                   {};

//                 const customerText = (
//                   reservation?.customers ||
//                   []
//                 )
//                   .map((customer) =>
//                     [
//                       customer?.firstName,
//                       customer?.lastName,
//                       customer?.firstNameFr,
//                       customer?.lastNameFr,
//                       customer?.firstNameAr,
//                       customer?.lastNameAr,
//                       customer?.firstNameArabic,
//                       customer?.lastNameArabic,
//                       customer?.arFirstName,
//                       customer?.arLastName,
//                       customer?.frFirstName,
//                       customer?.frLastName,
//                     ]
//                       .filter(Boolean)
//                       .join(" "),
//                   )
//                   .join(" ");

//                 const reservationText =
//                   [
//                     room?.number,
//                     room?.type,
//                     room?.capacity,
//                     room?.note,
//                     reservation?.number,
//                     reservation?.type,
//                     reservation?.capacity,
//                     reservation?.note,
//                     customerText,
//                   ]
//                     .filter(Boolean)
//                     .join(" ")
//                     .toLowerCase();

//                 return reservationText.includes(
//                   query,
//                 );
//               },
//             );

//           return {
//             ...group,
//             reservations:
//               hotelMatches
//                 ? hotelReservations
//                 : matchingReservations,
//             hotelMatches,
//           };
//         })
//         .filter(
//           (group) =>
//             group.hotelMatches ||
//             group.reservations.length >
//             0,
//         );
//     }, [
//       allHotelGroups,
//       search,
//     ]);

//   // =====================================================
//   // STATISTICS
//   // =====================================================

//   const totalHotels =
//     allHotelGroups.length;

//   const totalReservations =
//     reservations.length;

//   const totalCapacity =
//     reservations.reduce(
//       (sum, reservation) => {
//         const capacity =
//           Number(
//             reservation?.room
//               ?.capacity ??
//             reservation?.capacity ??
//             0,
//           );

//         return sum + capacity;
//       },
//       0,
//     );

//   const totalOccupancy =
//     reservations.reduce(
//       (sum, reservation) => {
//         const occupancy =
//           Number(
//             reservation?.occupancy ??
//             reservation?.customers
//               ?.length ??
//             0,
//           );

//         return sum + occupancy;
//       },
//       0,
//     );

//   const totalRemaining =
//     reservations.reduce(
//       (sum, reservation) => {
//         const capacity = Number(
//           reservation?.room?.capacity ??
//           reservation?.capacity ??
//           0,
//         );

//         const occupancy = Number(
//           reservation?.occupancy ??
//           reservation?.customers?.length ??
//           0,
//         );

//         return (
//           sum +
//           Math.max(
//             capacity - occupancy,
//             0,
//           )
//         );
//       },
//       0,
//     );

//   // =====================================================
//   // ADD HOTEL
//   // =====================================================

//   const openHotelModal =
//     async () => {
//       if (!canCreateHotels) {
//         return;
//       }

//       if (!tripId) {
//         await swalInfo(
//           "اختر رحلة أولاً",
//           "يجب تحديد الرحلة قبل إضافة فندق.",
//         );

//         return;
//       }

//       setHotelModal(true);
//     };

//   // =====================================================
//   // CREATE RESERVATION
//   // =====================================================

//   const handleCreateReservation =
//     async (hotel = null) => {
//       if (!canCreateReservations) {
//         return;
//       }

//       if (!tripId) {
//         await swalWarning(
//           "اختر رحلة",
//           "يجب اختيار رحلة أولاً.",
//         );

//         return;
//       }

//       if (hotel?._id) {
//         setEditingReservation({
//           hotelId: hotel._id,
//         });
//       } else {
//         setEditingReservation(
//           null,
//         );
//       }

//       setOpenModal(true);
//     };

//   // =====================================================
//   // EDIT RESERVATION
//   // =====================================================

//   const handleEditReservation =
//     (reservation) => {
//       if (
//         !canUpdateReservations ||
//         !reservation?._id
//       ) {
//         return;
//       }

//       setEditingReservation(
//         reservation,
//       );

//       setOpenModal(true);
//     };

//   // =====================================================
//   // DELETE RESERVATION
//   // =====================================================

//   const handleDeleteReservation =
//     async (
//       reservation,
//     ) => {
//       if (
//         !canDeleteReservations ||
//         !reservation?._id
//       ) {
//         return;
//       }

//       const customerCount =
//         Number(
//           reservation?.occupancy ??
//           reservation?.customers
//             ?.length ??
//           0,
//         );

//       if (customerCount > 0) {
//         await swalWarning(
//           "لا يمكن حذف الحجز",
//           "هذا الحجز يحتوي على معتمرين. قم بإزالة جميع المعتمرين أولاً، ثم احذف الحجز.",
//         );

//         return;
//       }

//       const roomNumber =
//         reservation?.room
//           ?.number ??
//         reservation?.number ??
//         "";

//       const result =
//         await swalConfirm(
//           "حذف الحجز؟",
//           `سيتم حذف الغرفة رقم ${roomNumber} من الحجوزات الفعلية.`,
//         );

//       if (!result.isConfirmed) {
//         return;
//       }

//       try {
//         await api.delete(
//           `/reservations/${reservation._id}`,
//         );

//         setReservations(
//           (previous) =>
//             previous.filter(
//               (item) =>
//                 String(
//                   item._id,
//                 ) !==
//                 String(
//                   reservation._id,
//                 ),
//             ),
//         );

//         await swalSuccess(
//           "تم الحذف",
//         );
//       } catch (error) {
//         console.error(
//           "DELETE RESERVATION ERROR:",
//           error.response?.data ||
//           error.message,
//         );

//         await swalError(
//           "فشل الحذف",
//           error.response?.data
//             ?.message ||
//           "حدث خطأ أثناء حذف الحجز.",
//         );
//       }
//     };

//   // =====================================================
//   // MODAL
//   // =====================================================

//   const closeModal = () => {
//     setOpenModal(false);
//     setEditingReservation(
//       null,
//     );
//   };

//   // =====================================================
//   // HOTEL TOGGLE
//   // =====================================================

//   const toggleHotel = (
//     hotelId,
//   ) => {
//     if (!hotelId) {
//       return;
//     }

//     const id =
//       String(hotelId);

//     setOpenHotels(
//       (previous) => ({
//         ...previous,
//         [id]: !previous[id],
//       }),
//     );
//   };

//   // =====================================================
//   // REFRESH
//   // =====================================================

//   const refreshReservations =
//     async () => {
//       await Promise.all([
//         loadReservations(),
//         loadHotels(),
//       ]);
//     };

//   // =====================================================
//   // HOTEL ADDED
//   // =====================================================

//   const handleHotelAdded =
//     async () => {
//       await loadHotels();
//     };

//   // =====================================================
//   // NO PERMISSION
//   // =====================================================

//   if (!canReadReservations) {
//     return (
//       <div
//         dir="rtl"
//         className="min-h-screen bg-[#F8FAFC] px-4 py-8 sm:px-6"
//       >
//         <div className="mx-auto flex min-h-[70vh] max-w-[1600px] items-center justify-center">
//           <div className="w-full max-w-md overflow-hidden rounded-3xl border border-gray-200 bg-white p-8 text-center shadow-sm">
//             <div
//               className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl"
//               style={{
//                 backgroundColor: `${ORANGE}12`,
//                 color: ORANGE,
//               }}
//             >
//               <AlertCircle size={27} />
//             </div>

//             <h2 className="mt-5 text-lg font-bold text-gray-900">
//               لا يمكن الوصول إلى الحجوزات
//             </h2>

//             <p className="mt-2 text-sm leading-6 text-gray-500">
//               ليس لديك الصلاحية اللازمة لعرض الحجوزات.
//             </p>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   // =====================================================
//   // UI
//   // =====================================================

//   return (
//     <div
//       dir="rtl"
//       className="min-h-screen bg-[#F8FAFC]"
//     >
//       <div className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6 sm:py-7 lg:px-8">

//         {/* HEADER */}

//         <div className="mb-6 overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
//           <div
//             className="h-1.5 w-full"
//             style={{
//               background: `linear-gradient(to left, ${ORANGE}, ${BLUE})`,
//             }}
//           />

//           <div className="p-5 sm:p-6">
//             <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">

//               <div className="flex items-center gap-4">
//                 <div
//                   className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
//                   style={{
//                     backgroundColor:
//                       BLUE,
//                   }}
//                 >
//                   <Hotel
//                     size={25}
//                     strokeWidth={1.8}
//                   />
//                 </div>

//                 <div>
//                   <div className="flex flex-wrap items-center gap-2">
//                     <h1 className="text-xl font-extrabold tracking-tight text-gray-900 sm:text-2xl">
//                       الحجوزات الفعلية
//                     </h1>

//                     {tripId && (
//                       <span
//                         className="rounded-full px-2.5 py-1 text-[10px] font-bold"
//                         style={{
//                           backgroundColor: `${BLUE}12`,
//                           color: BLUE,
//                         }}
//                       >
//                         الرحلة المحددة
//                       </span>
//                     )}
//                   </div>

//                   <p className="mt-1.5 max-w-2xl text-xs leading-5 text-gray-500 sm:text-sm">
//                     إدارة الفنادق والغرف المحجوزة للمعتمرين في الرحلة المحددة.
//                   </p>
//                 </div>
//               </div>

//               <div className="flex flex-col gap-2 sm:flex-row">
//                 {canCreateHotels && (
//                   <button
//                     type="button"
//                     onClick={
//                       openHotelModal
//                     }
//                     className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:-translate-y-0.5"
//                     style={{
//                       backgroundColor:
//                         ORANGE,
//                     }}
//                   >
//                     <Plus size={16} />
//                     إضافة فندق
//                   </button>
//                 )}

//                 {canCreateReservations && (
//                   <button
//                     type="button"
//                     onClick={() =>
//                       handleCreateReservation()
//                     }
//                     className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:-translate-y-0.5"
//                     style={{
//                       backgroundColor:
//                         BLUE,
//                     }}
//                   >
//                     <Plus size={16} />
//                     إضافة حجز
//                   </button>
//                 )}
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* TRIP */}

//         {canReadTrips && (
//           <div className="mb-5 rounded-3xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
//             <div className="mb-3 flex items-center gap-2">
//               <div
//                 className="flex h-8 w-8 items-center justify-center rounded-xl"
//                 style={{
//                   backgroundColor: `${BLUE}12`,
//                   color: BLUE,
//                 }}
//               >
//                 <Building2 size={15} />
//               </div>

//               <div>
//                 <p className="text-xs font-extrabold text-gray-800">
//                   الرحلة
//                 </p>

//                 <p className="text-[10px] text-gray-400">
//                   اختر الرحلة لإدارة حجوزاتها
//                 </p>
//               </div>
//             </div>

//             <TripSelect
//               tripId={tripId}
//               setTripId={setTripId}
//             />
//           </div>
//         )}

//         {!canReadTrips && (
//           <EmptyState
//             icon={AlertCircle}
//             title="لا يمكن عرض الرحلات"
//             description="ليس لديك الصلاحية اللازمة لعرض الرحلات."
//           />
//         )}

//         {canReadTrips &&
//           !tripId && (
//             <EmptyState
//               icon={Hotel}
//               title="اختر رحلة أولاً"
//               description="حدد الرحلة التي تريد إدارة حجوزاتها."
//             />
//           )}

//         {/* LOADING */}

//         {canReadTrips &&
//           tripId &&
//           (loading ||
//             loadingHotels) && (
//             <div className="rounded-3xl border border-gray-200 bg-white p-10 shadow-sm">
//               <div className="flex flex-col items-center justify-center">
//                 <Loader2
//                   size={30}
//                   className="animate-spin"
//                   style={{
//                     color: BLUE,
//                   }}
//                 />

//                 <p className="mt-3 text-xs font-bold text-gray-500">
//                   جاري تحميل البيانات...
//                 </p>
//               </div>
//             </div>
//           )}

//         {/* CONTENT */}

//         {canReadTrips &&
//           tripId &&
//           !loading &&
//           !loadingHotels && (
//             <>
//               {/* STATS */}

//               <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
//                 <StatCard
//                   icon={Building2}
//                   title="الفنادق"
//                   value={
//                     totalHotels
//                   }
//                   iconColor={
//                     BLUE
//                   }
//                 />

//                 <StatCard
//                   icon={BedDouble}
//                   title="الغرف المحجوزة"
//                   value={
//                     totalReservations
//                   }
//                   iconColor={
//                     ORANGE
//                   }
//                 />

//                 <StatCard
//                   icon={Users}
//                   title="السعة"
//                   value={
//                     totalCapacity
//                   }
//                   iconColor={
//                     BLUE
//                   }
//                 />

//                 <StatCard
//                   icon={Users}
//                   title="الأماكن المتبقية"
//                   value={
//                     totalRemaining
//                   }
//                   iconColor={
//                     ORANGE
//                   }
//                 />
//               </div>

//               {/* SEARCH */}

//               {allHotelGroups.length >
//                 0 && (
//                   <div className="mb-5 rounded-3xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
//                     <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
//                       <div>
//                         <h2 className="text-sm font-extrabold text-gray-800">
//                           الفنادق والحجوزات
//                         </h2>

//                         <p className="mt-1 text-[10px] text-gray-400">
//                           ابحث باسم الفندق أو الغرفة أو المعتمر
//                         </p>
//                       </div>

//                       <div className="relative w-full sm:max-w-sm">
//                         <Search
//                           size={16}
//                           className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
//                         />

//                         <input
//                           value={search}
//                           onChange={(
//                             event,
//                           ) =>
//                             setSearch(
//                               event
//                                 .target
//                                 .value,
//                             )
//                           }
//                           placeholder="بحث..."
//                           className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 pr-10 pl-10 text-xs outline-none transition focus:border-blue-300 focus:bg-white focus:ring-2 focus:ring-blue-100"
//                         />

//                         {search && (
//                           <button
//                             type="button"
//                             onClick={() =>
//                               setSearch(
//                                 "",
//                               )
//                             }
//                             className="absolute left-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
//                           >
//                             <X
//                               size={14}
//                             />
//                           </button>
//                         )}
//                       </div>
//                     </div>
//                   </div>
//                 )}

//               {/* NO HOTELS */}

//               {allHotelGroups.length ===
//                 0 && (
//                   <div className="rounded-3xl border border-gray-200 bg-white px-6 py-14 text-center shadow-sm">
//                     <div
//                       className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl"
//                       style={{
//                         backgroundColor: `${ORANGE}12`,
//                         color: ORANGE,
//                       }}
//                     >
//                       <Hotel
//                         size={27}
//                       />
//                     </div>

//                     <h2 className="mt-5 text-base font-extrabold text-gray-900">
//                       لا توجد فنادق
//                     </h2>

//                     <p className="mt-2 text-xs text-gray-500">
//                       أضف فندقًا إلى هذه الرحلة للبدء.
//                     </p>

//                     {canCreateHotels && (
//                       <button
//                         type="button"
//                         onClick={
//                           openHotelModal
//                         }
//                         className="mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white"
//                         style={{
//                           backgroundColor:
//                             ORANGE,
//                         }}
//                       >
//                         <Plus size={16} />
//                         إضافة فندق
//                       </button>
//                     )}
//                   </div>
//                 )}

//               {/* SEARCH EMPTY */}

//               {allHotelGroups.length >
//                 0 &&
//                 hotelGroups.length ===
//                 0 && (
//                   <div className="rounded-3xl border border-gray-200 bg-white px-6 py-14 text-center shadow-sm">
//                     <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
//                       <Search
//                         size={24}
//                       />
//                     </div>

//                     <h2 className="mt-4 text-sm font-extrabold text-gray-800">
//                       لا توجد نتائج
//                     </h2>

//                     <p className="mt-1 text-xs text-gray-400">
//                       جرّب البحث بكلمة مختلفة.
//                     </p>

//                     <button
//                       type="button"
//                       onClick={() =>
//                         setSearch(
//                           "",
//                         )
//                       }
//                       className="mt-4 rounded-xl px-4 py-2 text-xs font-bold text-white"
//                       style={{
//                         backgroundColor:
//                           BLUE,
//                       }}
//                     >
//                       مسح البحث
//                     </button>
//                   </div>
//                 )}

//               {/* HOTEL TABLES */}

//               {hotelGroups.length >
//                 0 && (
//                   <div className="space-y-4">
//                     {hotelGroups.map(
//                       (
//                         hotelGroup,
//                       ) => {
//                         const hotel =
//                           hotelGroup?.hotel;

//                         const hotelId =
//                           hotel?._id;

//                         if (
//                           !hotelId
//                         ) {
//                           return null;
//                         }

//                         return (
//                           <HotelReservationTable
//                             key={String(
//                               hotelId,
//                             )}
//                             hotelData={
//                               hotelGroup
//                             }
//                             reservations={
//                               hotelGroup.reservations
//                             }
//                             isOpen={
//                               openHotels[
//                               String(
//                                 hotelId,
//                               )
//                               ] !==
//                               false
//                             }
//                             onToggle={() =>
//                               toggleHotel(
//                                 hotelId,
//                               )
//                             }
//                             onAddReservation={
//                               canCreateReservations
//                                 ? () =>
//                                   handleCreateReservation(
//                                     hotel,
//                                   )
//                                 : undefined
//                             }
//                             onEditReservation={
//                               canUpdateReservations
//                                 ? handleEditReservation
//                                 : undefined
//                             }
//                             onDeleteReservation={
//                               canDeleteReservations
//                                 ? handleDeleteReservation
//                                 : undefined
//                             }
//                             onRefresh={
//                               refreshReservations
//                             }
//                             onReservationCustomersChange={
//                               handleReservationCustomersChange
//                             }
//                           />
//                         );
//                       },
//                     )}
//                   </div>
//                 )}
//             </>
//           )}
//       </div>

//       {/* RESERVATION MODAL */}

//       {openModal && (
//         <ReservationModal
//           tripId={tripId}
//           hotels={hotels}
//           reservation={
//             editingReservation
//           }
//           close={closeModal}
//           refresh={
//             refreshReservations
//           }
//         />
//       )}

//       {/* HOTEL MODAL */}

//       {hotelModal &&
//         tripId && (
//           <HotelModal
//             tripId={tripId}
//             close={() =>
//               setHotelModal(false)
//             }
//             refresh={
//               handleHotelAdded
//             }
//           />
//         )}
//     </div>
//   );
// }

// // =====================================================
// // EMPTY STATE
// // =====================================================

// function EmptyState({
//   icon: Icon,
//   title,
//   description,
// }) {
//   return (
//     <div className="rounded-3xl border border-gray-200 bg-white px-6 py-14 text-center shadow-sm">
//       <div
//         className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl"
//         style={{
//           backgroundColor: `${BLUE}12`,
//           color: BLUE,
//         }}
//       >
//         <Icon size={27} />
//       </div>

//       <h2 className="mt-5 text-base font-extrabold text-gray-900">
//         {title}
//       </h2>

//       <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-gray-500">
//         {description}
//       </p>
//     </div>
//   );
// }

// // =====================================================
// // STAT CARD
// // =====================================================

// function StatCard({
//   icon: Icon,
//   title,
//   value,
//   iconColor = BLUE,
// }) {
//   return (
//     <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
//       <div className="flex items-center justify-between gap-3">
//         <div
//           className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
//           style={{
//             backgroundColor: `${iconColor}12`,
//             color: iconColor,
//           }}
//         >
//           <Icon size={18} />
//         </div>

//         <div className="min-w-0 flex-1 text-right">
//           <p className="truncate text-[10px] font-bold text-gray-400">
//             {title}
//           </p>

//           <p className="mt-1 text-xl font-extrabold text-gray-900">
//             {value}
//           </p>
//         </div>
//       </div>
//     </div>
//   );
// }