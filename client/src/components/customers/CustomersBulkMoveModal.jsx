// import { createPortal } from "react-dom";
// import { useEffect, useMemo, useState } from "react";
// import {
//   X,
//   Plane,
//   Building2,
//   BedDouble,
//   Check,
//   Loader2,
//   AlertCircle,
//   ChevronDown,
//   Users,
//   UserRound,
//   ArrowRight,
// } from "lucide-react";
// import Swal from "sweetalert2";
// import api from "../../api";

// export default function CustomersBulkMoveModal({
//   open,
//   close,
//   customers = [],
//   customerIds = [],
//   currentTripId,
//   onSaved,
// }) {
//   const [trips, setTrips] = useState([]);
//   const [hotels, setHotels] = useState([]);
//   const [rooms, setRooms] = useState([]);

//   const [selectedTripId, setSelectedTripId] = useState("");
//   const [selectedHotelId, setSelectedHotelId] = useState("");
//   const [selectedRoomId, setSelectedRoomId] = useState("");

//   const [loadingTrips, setLoadingTrips] = useState(false);
//   const [loadingHotels, setLoadingHotels] = useState(false);
//   const [loadingRooms, setLoadingRooms] = useState(false);
//   const [saving, setSaving] = useState(false);

//   const [error, setError] = useState("");

//   // ============================================================
//   // RESET
//   // ============================================================

//   useEffect(() => {
//     if (!open) return;

//     setSelectedTripId("");
//     setSelectedHotelId("");
//     setSelectedRoomId("");

//     setHotels([]);
//     setRooms([]);

//     setError("");
//   }, [open]);

//   // ============================================================
//   // LOAD TRIPS
//   // ============================================================

//   useEffect(() => {
//     if (!open) return;

//     let cancelled = false;

//     const loadTrips = async () => {
//       try {
//         setLoadingTrips(true);
//         setError("");

//         const response = await api.get("/trips");

//         if (cancelled) return;

//         const list = Array.isArray(response?.data)
//           ? response.data
//           : Array.isArray(response?.data?.trips)
//             ? response.data.trips
//             : [];

//         setTrips(list);
//       } catch (err) {
//         if (cancelled) return;

//         console.error("Load trips error:", err);

//         setError(
//           err?.response?.data?.message ||
//           "تعذر تحميل الرحلات.",
//         );
//       } finally {
//         if (!cancelled) {
//           setLoadingTrips(false);
//         }
//       }
//     };

//     loadTrips();

//     return () => {
//       cancelled = true;
//     };
//   }, [open]);

//   // ============================================================
//   // LOAD HOTELS
//   // ============================================================

//   useEffect(() => {
//     if (!selectedTripId) {
//       setHotels([]);
//       setSelectedHotelId("");
//       setRooms([]);
//       setSelectedRoomId("");
//       return;
//     }

//     let cancelled = false;

//     const loadHotels = async () => {
//       try {
//         setLoadingHotels(true);
//         setError("");

//         const response = await api.get(
//           `/hotels/trip/${selectedTripId}`,
//         );

//         if (cancelled) return;

//         const list = Array.isArray(response?.data)
//           ? response.data
//           : Array.isArray(response?.data?.hotels)
//             ? response.data.hotels
//             : [];

//         setHotels(list);
//       } catch (err) {
//         if (cancelled) return;

//         console.error("Load hotels error:", err);

//         setHotels([]);

//         setError(
//           err?.response?.data?.message ||
//           "تعذر تحميل فنادق الرحلة.",
//         );
//       } finally {
//         if (!cancelled) {
//           setLoadingHotels(false);
//         }
//       }
//     };

//     loadHotels();

//     return () => {
//       cancelled = true;
//     };
//   }, [selectedTripId]);

//   // ============================================================
//   // LOAD ROOMS
//   // ============================================================

//   useEffect(() => {
//     if (!selectedTripId) {
//       setRooms([]);
//       setSelectedRoomId("");
//       return;
//     }

//     let cancelled = false;

//     const loadRooms = async () => {
//       try {
//         setLoadingRooms(true);
//         setError("");

//         const response = await api.get("/rooms", {
//           params: {
//             tripId: selectedTripId,
//             hotelId:
//               selectedHotelId || undefined,
//           },
//         });

//         if (cancelled) return;

//         const list = Array.isArray(response?.data)
//           ? response.data
//           : Array.isArray(response?.data?.rooms)
//             ? response.data.rooms
//             : [];

//         setRooms(list);
//       } catch (err) {
//         if (cancelled) return;

//         console.error("Load rooms error:", err);

//         setRooms([]);

//         setError(
//           err?.response?.data?.message ||
//           "تعذر تحميل الغرف.",
//         );
//       } finally {
//         if (!cancelled) {
//           setLoadingRooms(false);
//         }
//       }
//     };

//     loadRooms();

//     return () => {
//       cancelled = true;
//     };
//   }, [selectedTripId, selectedHotelId]);

//   // ============================================================
//   // HELPERS
//   // ============================================================

//   const normalizeId = (value) => {
//     if (!value) return "";

//     if (typeof value === "object") {
//       return String(
//         value?._id ||
//         value?.id ||
//         value?.hotelId ||
//         value?.roomId ||
//         "",
//       );
//     }

//     return String(value);
//   };

//   const getHotelId = (hotelItem) => {
//     return normalizeId(
//       hotelItem?.hotel?._id ||
//       hotelItem?.hotelId?._id ||
//       hotelItem?.hotelId ||
//       hotelItem?._id,
//     );
//   };

//   const getHotelName = (hotelItem) => {
//     const hotel =
//       hotelItem?.hotel || hotelItem;

//     return (
//       hotel?.name ||
//       hotel?.hotelName ||
//       hotel?.title ||
//       hotel?.nameAr ||
//       "فندق"
//     );
//   };

//   const getRoomHotelId = (room) => {
//     return normalizeId(
//       room?.hotelId?._id ||
//       room?.hotelId ||
//       room?.hotel?._id ||
//       room?.hotel,
//     );
//   };

//   const getRoomName = (room) => {
//     return (
//       room?.name ||
//       room?.roomName ||
//       room?.roomNumber ||
//       room?.number ||
//       `غرفة ${room?._id || ""}`
//     );
//   };

//   const getRoomCapacity = (room) => {
//     return (
//       room?.capacity ||
//       room?.maxCapacity ||
//       room?.beds ||
//       room?.numberOfBeds ||
//       "-"
//     );
//   };

//   const getRoomOccupancy = (room) => {
//     if (Array.isArray(room?.customers)) {
//       return room.customers.length;
//     }

//     if (
//       typeof room?.occupancy === "number"
//     ) {
//       return room.occupancy;
//     }

//     if (
//       typeof room?.occupied === "number"
//     ) {
//       return room.occupied;
//     }

//     return 0;
//   };

//   // ============================================================
//   // DESTINATION DATA
//   // ============================================================

//   const destinationHotels = useMemo(() => {
//     return hotels;
//   }, [hotels]);

//   const destinationRooms = useMemo(() => {
//     if (!selectedHotelId) {
//       return rooms;
//     }

//     return rooms.filter((room) => {
//       const roomHotelId =
//         getRoomHotelId(room);

//       return (
//         !roomHotelId ||
//         roomHotelId ===
//         String(selectedHotelId)
//       );
//     });
//   }, [rooms, selectedHotelId]);

//   const selectedRoom = useMemo(() => {
//     return destinationRooms.find(
//       (room) =>
//         String(room?._id) ===
//         String(selectedRoomId),
//     );
//   }, [
//     destinationRooms,
//     selectedRoomId,
//   ]);

//   const selectedTrip = useMemo(() => {
//     return trips.find(
//       (trip) =>
//         String(trip?._id) ===
//         String(selectedTripId),
//     );
//   }, [
//     trips,
//     selectedTripId,
//   ]);

//   const selectedHotel = useMemo(() => {
//     return destinationHotels.find(
//       (hotel) =>
//         getHotelId(hotel) ===
//         String(selectedHotelId),
//     );
//   }, [
//     destinationHotels,
//     selectedHotelId,
//   ]);

//   // ============================================================
//   // SAVE
//   // ============================================================

//   const handleSave = async () => {
//     setError("");

//     // ----------------------------------------------------------
//     // CUSTOMER VALIDATION
//     // ----------------------------------------------------------

//     if (!customerIds.length) {
//       setError(
//         "لم يتم تحديد أي عميل.",
//       );
//       return;
//     }

//     // ----------------------------------------------------------
//     // TRIP VALIDATION
//     // ----------------------------------------------------------

//     if (!selectedTripId) {
//       setError(
//         "اختر الرحلة الجديدة.",
//       );
//       return;
//     }

//     if (
//       currentTripId &&
//       String(currentTripId) ===
//       String(selectedTripId)
//     ) {
//       setError(
//         "اختر رحلة مختلفة عن الرحلة الحالية.",
//       );
//       return;
//     }

//     // ----------------------------------------------------------
//     // ROOM VALIDATION
//     // ----------------------------------------------------------

//     if (!selectedRoomId) {
//       setError(
//         "اختر الغرفة الجديدة.",
//       );
//       return;
//     }

//     // ----------------------------------------------------------
//     // ROOM CAPACITY WARNING
//     // ----------------------------------------------------------

//     const roomCapacity = Number(
//       getRoomCapacity(selectedRoom),
//     );

//     const roomOccupancy = Number(
//       getRoomOccupancy(selectedRoom),
//     );

//     if (
//       Number.isFinite(roomCapacity) &&
//       roomCapacity > 0 &&
//       roomOccupancy + customerIds.length >
//       roomCapacity
//     ) {
//       const result =
//         await Swal.fire({
//           icon: "warning",

//           title:
//             "الغرفة قد لا تتسع للجميع",

//           text:
//             `الغرفة تحتوي حاليًا على ` +
//             `${roomOccupancy} من أصل ` +
//             `${roomCapacity}، وسيتم نقل ` +
//             `${customerIds.length} عميل إليها.`,

//           showCancelButton: true,

//           confirmButtonText:
//             "متابعة",

//           cancelButtonText:
//             "إلغاء",

//           confirmButtonColor:
//             "#2563eb",
//         });

//       if (!result.isConfirmed) {
//         return;
//       }
//     }

//     // ----------------------------------------------------------
//     // FINAL CONFIRMATION
//     // ----------------------------------------------------------

//     const tripName =
//       selectedTrip?.name ||
//       selectedTrip?.title ||
//       selectedTrip?.tripName ||
//       "الرحلة الجديدة";

//     const hotelName = selectedHotel
//       ? getHotelName(selectedHotel)
//       : "الفندق المحدد";

//     const roomName = selectedRoom
//       ? getRoomName(selectedRoom)
//       : "الغرفة المحددة";

//     const confirmation =
//       await Swal.fire({
//         icon: "question",

//         title:
//           "نقل الحسابات بالكامل؟",

//         html: `
//           <div style="text-align:right;line-height:2">
//             <p>
//               سيتم نقل <strong>${customerIds.length}</strong> عميل محدد.
//             </p>

//             <p>
//               إذا كان العملاء تابعين لنفس الحساب،
//               فسيتم نقل <strong>الحساب بالكامل</strong>
//               وجميع العملاء المرتبطين به.
//             </p>

//             <p>
//               <strong>الرحلة:</strong>
//               ${tripName}
//             </p>

//             <p>
//               <strong>الفندق:</strong>
//               ${hotelName}
//             </p>

//             <p>
//               <strong>الغرفة:</strong>
//               ${roomName}
//             </p>

//             <p style="color:#dc2626;font-weight:700">
//               جميع عملاء الحساب سيحصلون على نفس الرحلة والغرفة.
//             </p>
//           </div>
//         `,

//         showCancelButton: true,

//         confirmButtonText:
//           "نعم، نقل الحسابات",

//         cancelButtonText:
//           "إلغاء",

//         confirmButtonColor:
//           "#2563eb",
//       });

//     if (!confirmation.isConfirmed) {
//       return;
//     }

//     // ----------------------------------------------------------
//     // SAVE
//     // ----------------------------------------------------------

//     try {
//       setSaving(true);

//       const response =
//         await api.put(
//           "/customers/move-many",
//           {
//             customerIds,
//             tripId: selectedTripId,
//             roomId: selectedRoomId,
//           },
//         );

//       const movedCount =
//         response?.data?.movedCount ??
//         response?.data
//           ?.movedCustomersCount ??
//         customerIds.length;

//       const movedAccountsCount =
//         response?.data
//           ?.movedAccountsCount ??
//         0;

//       await Swal.fire({
//         icon: "success",

//         title:
//           "تم النقل بنجاح",

//         text:
//           `تم نقل ${movedCount} عميل ` +
//           `ضمن ${movedAccountsCount} حساب.`,

//         timer: 1800,

//         showConfirmButton: false,
//       });

//       // --------------------------------------------------------
//       // CALLBACK
//       // --------------------------------------------------------

//       if (
//         typeof onSaved === "function"
//       ) {
//         await onSaved(
//           response?.data,
//         );
//       }

//       // --------------------------------------------------------
//       // CLOSE
//       // --------------------------------------------------------

//       close();
//     } catch (err) {
//       console.error(
//         "Bulk move error:",
//         err?.response?.data ||
//         err,
//       );

//       const message =
//         err?.response?.data
//           ?.error ||
//         err?.response?.data
//           ?.message ||
//         "حدث خطأ أثناء نقل العملاء المحددين.";

//       setError(message);

//       await Swal.fire({
//         icon: "error",

//         title:
//           "تعذر النقل",

//         text: message,

//         confirmButtonText:
//           "حسنًا",
//       });
//     } finally {
//       setSaving(false);
//     }
//   };

//   // ============================================================
//   // CLOSED
//   // ============================================================

//   if (!open) {
//     return null;
//   }

//   // ============================================================
//   // RENDER
//   // ============================================================

//   return createPortal(
//     <div
//       dir="rtl"
//       className="
//         fixed
//         inset-0
//         z-[99999]
//         flex
//         items-center
//         justify-center
//         bg-slate-950/50
//         p-4
//         backdrop-blur-sm
//       "
//       onMouseDown={(event) => {
//         if (
//           event.target ===
//           event.currentTarget &&
//           !saving
//         ) {
//           close();
//         }
//       }}
//     >
//       <div
//         className="
//           flex
//           max-h-[92vh]
//           w-full
//           max-w-3xl
//           flex-col
//           overflow-hidden
//           rounded-[28px]
//           border
//           border-slate-200
//           bg-white
//           shadow-2xl
//         "
//       >
//         {/* ====================================================
//             HEADER
//         ==================================================== */}

//         <div
//           className="
//             flex
//             items-center
//             justify-between
//             border-b
//             border-slate-100
//             bg-slate-50/80
//             px-6
//             py-5
//           "
//         >
//           <div>
//             <div className="flex items-center gap-3">
//               <div
//                 className="
//                   flex
//                   h-11
//                   w-11
//                   items-center
//                   justify-center
//                   rounded-2xl
//                   bg-blue-600
//                   text-white
//                   shadow-lg
//                   shadow-blue-600/20
//                 "
//               >
//                 <ArrowRight size={21} />
//               </div>

//               <div>
//                 <h2 className="text-lg font-black text-slate-900">
//                   نقل الحسابات
//                 </h2>

//                 <p className="mt-0.5 text-xs font-bold text-slate-400">
//                   تم تحديد{" "}
//                   {customerIds.length}{" "}
//                   عميل
//                 </p>
//               </div>
//             </div>
//           </div>

//           <button
//             type="button"
//             onClick={close}
//             disabled={saving}
//             className="
//               rounded-xl
//               p-2
//               text-slate-400
//               transition
//               hover:bg-slate-100
//               hover:text-slate-700
//               disabled:opacity-50
//             "
//           >
//             <X size={20} />
//           </button>
//         </div>

//         {/* ====================================================
//             BODY
//         ==================================================== */}

//         <div className="flex-1 overflow-y-auto p-6">
//           <div className="space-y-5">

//             {/* ==================================================
//                 SELECTED CUSTOMERS
//             ================================================== */}

//             <div
//               className="
//                 rounded-2xl
//                 border
//                 border-slate-200
//                 bg-slate-50
//                 p-4
//               "
//             >
//               <div className="mb-3 flex items-center justify-between">
//                 <div className="flex items-center gap-2">
//                   <Users
//                     size={17}
//                     className="text-blue-600"
//                   />

//                   <span className="text-sm font-black text-slate-800">
//                     العملاء المحددون
//                   </span>
//                 </div>

//                 <span
//                   className="
//                     rounded-lg
//                     bg-blue-100
//                     px-2.5
//                     py-1
//                     text-[11px]
//                     font-black
//                     text-blue-700
//                   "
//                 >
//                   {customerIds.length}
//                 </span>
//               </div>

//               <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto">
//                 {customers.map(
//                   (customer) => (
//                     <div
//                       key={customer?._id}
//                       className="
//                         flex
//                         items-center
//                         gap-2
//                         rounded-xl
//                         border
//                         border-slate-200
//                         bg-white
//                         px-3
//                         py-2
//                       "
//                     >
//                       <UserRound
//                         size={14}
//                         className="text-slate-400"
//                       />

//                       <span
//                         className="
//                           max-w-[180px]
//                           truncate
//                           text-[11px]
//                           font-extrabold
//                           text-slate-700
//                         "
//                       >
//                         {customer?.name ||
//                           customer?.fullName ||
//                           customer?.firstName ||
//                           customer?.arabicName ||
//                           "عميل"}
//                       </span>
//                     </div>
//                   ),
//                 )}
//               </div>
//             </div>

//             {/* ==================================================
//                 IMPORTANT RULE
//             ================================================== */}

//             <div
//               className="
//                 rounded-2xl
//                 border
//                 border-blue-200
//                 bg-blue-50
//                 p-4
//               "
//             >
//               <div className="flex items-start gap-3">
//                 <div
//                   className="
//                     flex
//                     h-10
//                     w-10
//                     shrink-0
//                     items-center
//                     justify-center
//                     rounded-xl
//                     bg-blue-600
//                     text-white
//                     shadow-sm
//                   "
//                 >
//                   <Users size={18} />
//                 </div>

//                 <div>
//                   <p className="text-xs font-black text-blue-900">
//                     سيتم نقل الحسابات بالكامل
//                   </p>

//                   <p className="mt-1 text-[11px] font-bold leading-6 text-blue-700">
//                     عند تحديد أي عميل، سيتم نقل
//                     الحساب المرتبط به بالكامل إلى
//                     الرحلة الجديدة، بما في ذلك جميع
//                     العملاء المرتبطين بنفس الحساب.
//                   </p>

//                   <p className="mt-1 text-[11px] font-black leading-6 text-blue-800">
//                     جميع عملاء الحساب سيحصلون على
//                     نفس الفندق والغرفة المحددين.
//                   </p>
//                 </div>
//               </div>
//             </div>

//             {/* ==================================================
//                 TRIP
//             ================================================== */}

//             <div>
//               <label className="mb-2 block text-xs font-black text-slate-700">
//                 الرحلة الجديدة
//               </label>

//               <div className="relative">
//                 <Plane
//                   size={17}
//                   className="
//                     pointer-events-none
//                     absolute
//                     right-3
//                     top-1/2
//                     -translate-y-1/2
//                     text-slate-400
//                   "
//                 />

//                 <select
//                   value={selectedTripId}
//                   onChange={(event) => {
//                     setSelectedTripId(
//                       event.target.value,
//                     );

//                     setSelectedHotelId("");
//                     setSelectedRoomId("");
//                   }}
//                   disabled={
//                     loadingTrips ||
//                     saving
//                   }
//                   className="
//                     w-full
//                     appearance-none
//                     rounded-xl
//                     border
//                     border-slate-200
//                     bg-white
//                     py-3
//                     pr-10
//                     pl-10
//                     text-xs
//                     font-bold
//                     text-slate-700
//                     outline-none
//                     transition
//                     focus:border-blue-500
//                     focus:ring-4
//                     focus:ring-blue-500/10
//                     disabled:bg-slate-50
//                   "
//                 >
//                   <option value="">
//                     {loadingTrips
//                       ? "جاري تحميل الرحلات..."
//                       : "اختر الرحلة"}
//                   </option>

//                   {trips.map((trip) => (
//                     <option
//                       key={trip?._id}
//                       value={trip?._id}
//                     >
//                       {trip?.name ||
//                         trip?.title ||
//                         trip?.tripName ||
//                         trip?.reference ||
//                         `رحلة ${trip?._id}`}
//                     </option>
//                   ))}
//                 </select>

//                 <ChevronDown
//                   size={16}
//                   className="
//                     pointer-events-none
//                     absolute
//                     left-3
//                     top-1/2
//                     -translate-y-1/2
//                     text-slate-400
//                   "
//                 />
//               </div>
//             </div>

//             {/* ==================================================
//                 HOTEL
//             ================================================== */}

//             <div>
//               <label className="mb-2 block text-xs font-black text-slate-700">
//                 الفندق
//               </label>

//               <div className="relative">
//                 <Building2
//                   size={17}
//                   className="
//                     pointer-events-none
//                     absolute
//                     right-3
//                     top-1/2
//                     -translate-y-1/2
//                     text-slate-400
//                   "
//                 />

//                 <select
//                   value={selectedHotelId}
//                   onChange={(event) => {
//                     setSelectedHotelId(
//                       event.target.value,
//                     );

//                     setSelectedRoomId("");
//                   }}
//                   disabled={
//                     !selectedTripId ||
//                     loadingHotels ||
//                     saving
//                   }
//                   className="
//                     w-full
//                     appearance-none
//                     rounded-xl
//                     border
//                     border-slate-200
//                     bg-white
//                     py-3
//                     pr-10
//                     pl-10
//                     text-xs
//                     font-bold
//                     text-slate-700
//                     outline-none
//                     transition
//                     focus:border-blue-500
//                     focus:ring-4
//                     focus:ring-blue-500/10
//                     disabled:bg-slate-50
//                   "
//                 >
//                   <option value="">
//                     {!selectedTripId
//                       ? "اختر الرحلة أولًا"
//                       : loadingHotels
//                         ? "جاري تحميل الفنادق..."
//                         : "اختر الفندق"}
//                   </option>

//                   {destinationHotels.map(
//                     (hotel, index) => {
//                       const id =
//                         getHotelId(
//                           hotel,
//                         );

//                       return (
//                         <option
//                           key={
//                             id ||
//                             `hotel-${index}`
//                           }
//                           value={id}
//                         >
//                           {getHotelName(
//                             hotel,
//                           )}
//                         </option>
//                       );
//                     },
//                   )}
//                 </select>

//                 <ChevronDown
//                   size={16}
//                   className="
//                     pointer-events-none
//                     absolute
//                     left-3
//                     top-1/2
//                     -translate-y-1/2
//                     text-slate-400
//                   "
//                 />
//               </div>
//             </div>

//             {/* ==================================================
//                 ROOM
//             ================================================== */}

//             <div>
//               <label className="mb-2 block text-xs font-black text-slate-700">
//                 الغرفة الجديدة
//               </label>

//               <div className="relative">
//                 <BedDouble
//                   size={17}
//                   className="
//                     pointer-events-none
//                     absolute
//                     right-3
//                     top-1/2
//                     -translate-y-1/2
//                     text-slate-400
//                   "
//                 />

//                 <select
//                   value={selectedRoomId}
//                   onChange={(event) =>
//                     setSelectedRoomId(
//                       event.target.value,
//                     )
//                   }
//                   disabled={
//                     !selectedTripId ||
//                     loadingRooms ||
//                     saving
//                   }
//                   className="
//                     w-full
//                     appearance-none
//                     rounded-xl
//                     border
//                     border-slate-200
//                     bg-white
//                     py-3
//                     pr-10
//                     pl-10
//                     text-xs
//                     font-bold
//                     text-slate-700
//                     outline-none
//                     transition
//                     focus:border-blue-500
//                     focus:ring-4
//                     focus:ring-blue-500/10
//                     disabled:bg-slate-50
//                   "
//                 >
//                   <option value="">
//                     {!selectedTripId
//                       ? "اختر الرحلة أولًا"
//                       : loadingRooms
//                         ? "جاري تحميل الغرف..."
//                         : !destinationRooms.length
//                           ? "لا توجد غرف"
//                           : "اختر الغرفة"}
//                   </option>

//                   {destinationRooms.map(
//                     (room) => {
//                       const capacity =
//                         getRoomCapacity(
//                           room,
//                         );

//                       const occupancy =
//                         getRoomOccupancy(
//                           room,
//                         );

//                       return (
//                         <option
//                           key={room?._id}
//                           value={room?._id}
//                         >
//                           {getRoomName(
//                             room,
//                           )}{" "}
//                           — السعة{" "}
//                           {capacity}{" "}
//                           — المشغول{" "}
//                           {occupancy}
//                         </option>
//                       );
//                     },
//                   )}
//                 </select>

//                 <ChevronDown
//                   size={16}
//                   className="
//                     pointer-events-none
//                     absolute
//                     left-3
//                     top-1/2
//                     -translate-y-1/2
//                     text-slate-400
//                   "
//                 />
//               </div>
//             </div>

//             {/* ==================================================
//                 SUMMARY
//             ================================================== */}

//             {selectedTripId &&
//               selectedRoomId && (
//                 <div
//                   className="
//                     rounded-2xl
//                     border
//                     border-blue-100
//                     bg-blue-50
//                     p-4
//                   "
//                 >
//                   <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
//                     <div>
//                       <p className="text-[10px] font-black text-blue-500">
//                         الرحلة
//                       </p>

//                       <p className="mt-1 truncate text-xs font-black text-blue-900">
//                         {selectedTrip?.name ||
//                           selectedTrip?.title ||
//                           selectedTrip?.tripName ||
//                           "الرحلة المحددة"}
//                       </p>
//                     </div>

//                     <div>
//                       <p className="text-[10px] font-black text-blue-500">
//                         الفندق
//                       </p>

//                       <p className="mt-1 truncate text-xs font-black text-blue-900">
//                         {selectedHotel
//                           ? getHotelName(
//                             selectedHotel,
//                           )
//                           : "الفندق المحدد"}
//                       </p>
//                     </div>

//                     <div>
//                       <p className="text-[10px] font-black text-blue-500">
//                         الغرفة
//                       </p>

//                       <p className="mt-1 truncate text-xs font-black text-blue-900">
//                         {selectedRoom
//                           ? getRoomName(
//                             selectedRoom,
//                           )
//                           : "الغرفة المحددة"}
//                       </p>
//                     </div>
//                   </div>
//                 </div>
//               )}

//             {/* ==================================================
//                 ERROR
//             ================================================== */}

//             {error && (
//               <div
//                 className="
//                   flex
//                   items-start
//                   gap-3
//                   rounded-2xl
//                   border
//                   border-red-200
//                   bg-red-50
//                   p-4
//                   text-red-700
//                 "
//               >
//                 <AlertCircle
//                   size={18}
//                   className="mt-0.5 shrink-0"
//                 />

//                 <p className="text-xs font-bold leading-6">
//                   {error}
//                 </p>
//               </div>
//             )}
//           </div>
//         </div>

//         {/* ====================================================
//             FOOTER
//         ==================================================== */}

//         <div
//           className="
//             flex
//             flex-col-reverse
//             gap-2
//             border-t
//             border-slate-100
//             bg-slate-50/70
//             p-5
//             sm:flex-row
//             sm:justify-end
//           "
//         >
//           <button
//             type="button"
//             onClick={close}
//             disabled={saving}
//             className="
//               rounded-xl
//               border
//               border-slate-200
//               bg-white
//               px-5
//               py-3
//               text-xs
//               font-black
//               text-slate-600
//               transition
//               hover:bg-slate-100
//               disabled:opacity-50
//             "
//           >
//             إلغاء
//           </button>

//           <button
//             type="button"
//             onClick={handleSave}
//             disabled={
//               saving ||
//               !selectedTripId ||
//               !selectedRoomId ||
//               !customerIds.length
//             }
//             className="
//               inline-flex
//               items-center
//               justify-center
//               gap-2
//               rounded-xl
//               bg-blue-600
//               px-6
//               py-3
//               text-xs
//               font-black
//               text-white
//               shadow-lg
//               shadow-blue-600/20
//               transition
//               hover:bg-blue-700
//               disabled:cursor-not-allowed
//               disabled:opacity-50
//             "
//           >
//             {saving ? (
//               <>
//                 <Loader2
//                   size={17}
//                   className="animate-spin"
//                 />

//                 جاري النقل...
//               </>
//             ) : (
//               <>
//                 <ArrowRight size={17} />

//                 نقل الحسابات
//               </>
//             )}
//           </button>
//         </div>
//       </div>
//     </div>,
//     document.body,
//   );
// }