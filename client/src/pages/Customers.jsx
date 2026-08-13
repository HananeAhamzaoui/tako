
import { useQuery } from "@tanstack/react-query";

import { useState } from "react";

import TripSelect from "../components/customers/TripSelect";
import HotelCard from "../components/customers/HotelCard";
import CustomerModal from "../components/customers/CustomerModal";
import RoomModal from "../components/customers/RoomModal";
import HotelModal from "../components/customers/HotelModal";

import api from "../api";

export default function Customers() {
  const [tripId, setTripId] = useState(null);

  const [customerModal, setCustomerModal] = useState(null);
  const [roomModal, setRoomModal] = useState(null);
  const [hotelModal, setHotelModal] = useState(false);

  // ============================================
  // LOAD HOTELS + ROOMS + CUSTOMERS
  // ============================================

  const {
    data = [],
    isLoading,
    isFetching,
  } = useQuery({
    queryKey: ["customers", tripId],

    queryFn: async () => {
      const res = await api.get(`/customers/trip/${tripId}`);

      // Sort rooms by number of customers
      const sortedHotels = [...res.data]
        .map((hotel) => {
          const rooms = [...(hotel.rooms || [])];

          rooms.sort((a, b) => {
            const aCustomers = a.customers?.length || 0;
            const bCustomers = b.customers?.length || 0;

            return bCustomers - aCustomers;
          });

          return {
            ...hotel,
            rooms,
          };
        })

        // Sort hotels by total customers
        .sort((a, b) => {
          const aCustomers = (a.rooms || []).reduce(
            (total, room) =>
              total + (room.customers?.length || 0),
            0,
          );

          const bCustomers = (b.rooms || []).reduce(
            (total, room) =>
              total + (room.customers?.length || 0),
            0,
          );

          return bCustomers - aCustomers;
        });

      return sortedHotels;
    },

    enabled: !!tripId,
  });

  // ============================================
  // TRIP CHANGE
  // ============================================

  const handleTripChange = (id) => {
    setTripId(id);
  };

  return (
    <div>
      {/* ============================================ */}
      {/* HEADER */}
      {/* ============================================ */}

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h4 className="text-xl font-bold text-gray-800">
          المعتمرين
        </h4>

        <TripSelect
          setTripId={handleTripChange}
        />

        {tripId && (
          <button
            onClick={() => setHotelModal(true)}
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-700"
          >
            + إضافة فندق
          </button>
        )}
      </div>

      {/* ============================================ */}
      {/* NO TRIP */}
      {/* ============================================ */}

      {!tripId && (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-gray-400">
          اختر رحلة لعرض الفنادق والغرف
        </div>
      )}

      {/* ============================================ */}
      {/* LOADING */}
      {/* ============================================ */}

      {tripId && isLoading && (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-gray-500">
          جاري تحميل البيانات...
        </div>
      )}

      {/* ============================================ */}
      {/* REFRESHING INDICATOR */}
      {/* ============================================ */}

      {tripId && isFetching && !isLoading && (
        <div className="mb-3 text-center text-xs text-gray-400">
          جاري تحديث البيانات...
        </div>
      )}

      {/* ============================================ */}
      {/* HOTELS */}
      {/* ============================================ */}

      {tripId && !isLoading && data.length > 0 && (
        <div className="space-y-5">
          {data.map((hotel) => (
            <HotelCard
              key={hotel.hotel._id}
              hotel={hotel}
              openRoomModal={(hotelData) =>
                setRoomModal(hotelData)
              }
              openCustomerModal={(room) =>
                setCustomerModal(room)
              }
            />
          ))}
        </div>
      )}

      {/* ============================================ */}
      {/* NO HOTELS */}
      {/* ============================================ */}

      {tripId && !isLoading && data.length === 0 && (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-gray-500">
            لا توجد فنادق في قاعدة البيانات
          </p>

          <button
            onClick={() => setHotelModal(true)}
            className="mt-4 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
          >
            + إضافة فندق
          </button>
        </div>
      )}

      {/* ============================================ */}
      {/* HOTEL MODAL */}
      {/* ============================================ */}

      {tripId && hotelModal && (
        <HotelModal
          close={() => setHotelModal(false)}
          refresh={() => {
            // React Query automatically refetches
            // when this query is invalidated.
          }}
        />
      )}

      {/* ============================================ */}
      {/* ROOM MODAL */}
      {/* ============================================ */}

      {tripId && roomModal && (
        <RoomModal
          hotel={roomModal}
          close={() => setRoomModal(null)}
          refresh={() => {
            // React Query handles the refresh.
          }}
        />
      )}

      {/* ============================================ */}
      {/* CUSTOMER MODAL */}
      {/* ============================================ */}

      {tripId && customerModal && (
        <CustomerModal
          tripId={tripId}
          room={customerModal}
          close={() => setCustomerModal(null)}
        />
      )}
    </div>
  );
}