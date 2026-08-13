import { useEffect, useState } from "react";
import api from "../../api";

export default function TripSelect({ setTripId, setData }) {
  const [trips, setTrips] = useState([]);

  useEffect(() => {
    const loadTrips = async () => {
      try {
        const res = await api.get("/trips");

        setTrips(res.data);
      } catch (error) {
        console.error(
          "LOAD TRIPS ERROR:",
          error.response?.data || error.message,
        );
      }
    };

    loadTrips();
  }, []);

  const change = (e) => {
    const tripId = e.target.value;

    if (!tripId) {
      setTripId(null);
      setData([]);
      return;
    }

    setTripId(tripId);
  };

  return (
    <select
      onChange={change}
      defaultValue=""
      className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 outline-none transition focus:border-gray-500 focus:ring-1 focus:ring-gray-300"
    >
      <option value="">اختر الرحلة</option>

      {trips.map((trip) => (
        <option key={trip._id} value={trip._id}>
          {trip.name}
        </option>
      ))}
    </select>
  );
}
