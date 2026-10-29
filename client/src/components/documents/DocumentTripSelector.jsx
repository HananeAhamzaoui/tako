// import { useEffect, useState } from "react";
// import { CalendarDays, ChevronDown } from "lucide-react";
// import api from "../../api";

// export default function DocumentTripSelector({ selectedTrip, onSelectTrip }) {
//   const [trips, setTrips] = useState([]);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     const fetchTrips = async () => {
//       try {
//         const response = await api.get("/trips");
//         setTrips(response.data || []);
//       } catch (error) {
//       } finally {
//         setLoading(false);
//       }
//     };

//     fetchTrips();
//   }, []);

//   return (
//     <div className="mb-6">
//       <label className="mb-2 block text-sm font-medium text-gray-700">
//         Select Trip
//       </label>

//       <div className="relative max-w-xl">
//         <CalendarDays
//           size={18}
//           className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
//         />

//         <select
//           value={selectedTrip || ""}
//           onChange={(e) => onSelectTrip(e.target.value)}
//           disabled={loading}
//           className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-10 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
//         >
//           <option value="">
//             {loading ? "Loading trips..." : "Select a trip"}
//           </option>

//           {trips.map((trip) => (
//             <option key={trip._id} value={trip._id}>
//               {trip.name || "Unnamed trip"}
//               {trip.startDate
//                 ? ` — ${new Date(trip.startDate).toLocaleDateString()}`
//                 : ""}
//             </option>
//           ))}
//         </select>

//         <ChevronDown
//           size={18}
//           className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
//         />
//       </div>
//     </div>
//   );
// }
