import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import TripSelect from "../components/customers/TripSelect";
import HotelCard from "../components/customers/HotelCard";
import CustomerModal from "../components/customers/CustomerModal";
import RoomModal from "../components/customers/RoomModal";
import HotelModal from "../components/customers/HotelModal";

import api from "../api";

export default function Customers() {
  const queryClient = useQueryClient();

  // =====================================================
  // URL
  // =====================================================

  const [searchParams, setSearchParams] = useSearchParams();

  const tripId = searchParams.get("tripId");

  // =====================================================
  // MODALS
  // =====================================================

  const [customerModal, setCustomerModal] = useState(null);

  const [roomModal, setRoomModal] = useState(null);

  const [hotelModal, setHotelModal] = useState(false);

  // =====================================================
  // FILTERS
  // =====================================================

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");

  const [hotelFilter, setHotelFilter] = useState("all");

  // =====================================================
  // DOCUMENT STATUS
  // =====================================================

  const getDocumentStatus = (customer) => {
    const passport = customer?.passportId;
    const visa = customer?.visaId;
    const ticket = customer?.ticketId;

    const passportComplete =
      !!passport && !!String(passport.number || "").trim();

    const visaRequired = customer?.visaRequired !== false;

    const ticketRequired = customer?.ticketRequired !== false;

    const visaComplete =
      !visaRequired || (!!visa && visa.status === "approved" && !!visa.image);

    const ticketComplete =
      !ticketRequired ||
      (!!ticket && ticket.status === "approved" && !!ticket.image);

    return {
      passportComplete,
      visaComplete,
      ticketComplete,

      complete: passportComplete && visaComplete && ticketComplete,
    };
  };

  // =====================================================
  // LOAD DATA
  // =====================================================

  const {
    data = [],
    isLoading,
    isFetching,
  } = useQuery({
    queryKey: ["customers", tripId],

    queryFn: async () => {
      const res = await api.get(`/customers/trip/${tripId}`);

      const responseData = Array.isArray(res.data) ? res.data : [];

      // =================================================
      // SORT ROOMS
      // =================================================

      const sortedHotels = [...responseData]
        .map((hotel) => {
          const rooms = [...(hotel?.rooms || [])];

          rooms.sort((a, b) => {
            const aCustomers = a?.customers?.length || 0;

            const bCustomers = b?.customers?.length || 0;

            return bCustomers - aCustomers;
          });

          return {
            ...hotel,
            rooms,
          };
        })

        // ===============================================
        // SORT HOTELS
        // ===============================================

        .sort((a, b) => {
          const aCustomers = (a?.rooms || []).reduce(
            (total, room) => total + (room?.customers?.length || 0),
            0,
          );

          const bCustomers = (b?.rooms || []).reduce(
            (total, room) => total + (room?.customers?.length || 0),
            0,
          );

          return bCustomers - aCustomers;
        });

      return sortedHotels;
    },

    enabled: !!tripId,
  });

  // =====================================================
  // TOTALS
  // =====================================================

  const statistics = useMemo(() => {
    let rooms = 0;
    let customers = 0;
    let missingDocuments = 0;

    data.forEach((hotel) => {
      (hotel?.rooms || []).forEach((room) => {
        rooms += 1;

        (room?.customers || []).forEach((customer) => {
          customers += 1;

          const documentStatus = getDocumentStatus(customer);

          if (!documentStatus.complete) {
            missingDocuments += 1;
          }
        });
      });
    });

    return {
      hotels: data.length,
      rooms,
      customers,
      missingDocuments,
    };
  }, [data]);

  // =====================================================
  // FILTER DATA
  // =====================================================

  const filteredHotels = useMemo(() => {
    const query = search.trim().toLowerCase();

    return data
      .map((hotel) => {
        const hotelName = hotel?.hotel?.name?.toLowerCase() || "";

        const hotelCity = hotel?.hotel?.city?.toLowerCase() || "";

        const hotelMatches =
          hotelFilter === "all" ||
          String(hotel?.hotel?._id) === String(hotelFilter);

        if (!hotelMatches) {
          return null;
        }

        const filteredRooms = (hotel?.rooms || [])
          .map((room) => {
            const filteredCustomers = (room?.customers || []).filter(
              (customer) => {
                const fullArabicName = `${customer?.arFirstName || ""} ${
                  customer?.arLastName || ""
                }`.toLowerCase();

                const fullFrenchName = `${customer?.frFirstName || ""} ${
                  customer?.frLastName || ""
                }`.toLowerCase();

                const passportNumber =
                  typeof customer?.passportId === "object"
                    ? String(customer.passportId?.number || "").toLowerCase()
                    : "";

                const customerMatches =
                  !query ||
                  fullArabicName.includes(query) ||
                  fullFrenchName.includes(query) ||
                  passportNumber.includes(query) ||
                  hotelName.includes(query) ||
                  hotelCity.includes(query);

                if (!customerMatches) {
                  return false;
                }

                const complete = getDocumentStatus(customer).complete;

                if (statusFilter === "complete" && !complete) {
                  return false;
                }

                if (statusFilter === "missing" && complete) {
                  return false;
                }

                return true;
              },
            );

            return {
              ...room,
              customers: filteredCustomers,
            };
          })
          .filter(
            (room) =>
              room.customers.length > 0 || (!query && statusFilter === "all"),
          );

        if (filteredRooms.length === 0) {
          return null;
        }

        return {
          ...hotel,
          rooms: filteredRooms,
        };
      })
      .filter(Boolean);
  }, [data, search, statusFilter, hotelFilter]);

  // =====================================================
  // TRIP CHANGE
  // =====================================================

  const handleTripChange = (id) => {
    // -----------------------------------------------
    // Update URL
    // -----------------------------------------------

    setSearchParams({
      tripId: id,
    });

    // -----------------------------------------------
    // Reset filters
    // -----------------------------------------------

    setSearch("");

    setStatusFilter("all");

    setHotelFilter("all");

    // -----------------------------------------------
    // Close modals
    // -----------------------------------------------

    setCustomerModal(null);

    setRoomModal(null);

    setHotelModal(false);
  };

  // =====================================================
  // REFRESH
  // =====================================================

  const refreshCustomers = async () => {
    if (!tripId) {
      return;
    }

    await queryClient.invalidateQueries({
      queryKey: ["customers", tripId],
    });
  };

  // =====================================================
  // UNIQUE HOTELS FOR FILTER
  // =====================================================

  const filterHotels = useMemo(() => {
    const seen = new Set();

    return data.filter((hotel) => {
      const id = hotel?.hotel?._id;

      if (!id || seen.has(String(id))) {
        return false;
      }

      seen.add(String(id));

      return true;
    });
  }, [data]);

  // =====================================================
  // UI
  // =====================================================

  return (
    <div
      dir="rtl"
      className="min-h-full bg-[#f7f8fa] px-4 py-5 sm:px-6 lg:px-8"
    >
      {/* =================================================
          PAGE HEADER
      ================================================= */}

      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-900 text-lg text-white shadow-sm">
              👥
            </div>

            <div>
              <h1 className="text-xl font-bold text-gray-900">المعتمرون</h1>

              <p className="mt-0.5 text-xs text-gray-500">
                إدارة الفنادق والغرف والمعتمرين
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* =============================================
              TRIP SELECT STAYS
          ============================================= */}

          <TripSelect setTripId={handleTripChange} />

          {tripId && (
            <button
              type="button"
              onClick={() => setHotelModal(true)}
              className="rounded-xl bg-gray-900 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-gray-800"
            >
              + إضافة فندق
            </button>
          )}
        </div>
      </div>

      {/* =================================================
          NO TRIP
      ================================================= */}

      {!tripId && (
        <div className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-2xl">
            🏨
          </div>

          <h3 className="mt-4 text-sm font-bold text-gray-800">
            اختر رحلة للبدء
          </h3>

          <p className="mt-1 text-xs text-gray-400">
            اختر رحلة لعرض الفنادق والغرف والمعتمرين
          </p>
        </div>
      )}

      {/* =================================================
          CONTENT
      ================================================= */}

      {tripId && (
        <>
          {/* =============================================
              STATISTICS
          ============================================= */}

          {!isLoading && (
            <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                <p className="text-[11px] font-medium text-gray-400">الفنادق</p>

                <p className="mt-1 text-xl font-bold text-gray-900">
                  {statistics.hotels}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                <p className="text-[11px] font-medium text-gray-400">الغرف</p>

                <p className="mt-1 text-xl font-bold text-gray-900">
                  {statistics.rooms}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                <p className="text-[11px] font-medium text-gray-400">
                  المعتمرون
                </p>

                <p className="mt-1 text-xl font-bold text-gray-900">
                  {statistics.customers}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                <p className="text-[11px] font-medium text-gray-400">
                  وثائق ناقصة
                </p>

                <p className="mt-1 text-xl font-bold text-orange-500">
                  {statistics.missingDocuments}
                </p>
              </div>
            </div>
          )}

          {/* =============================================
              FILTER BAR
          ============================================= */}

          {!isLoading && data.length > 0 && (
            <div className="mb-5 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm">
              <div className="flex flex-col gap-2 lg:flex-row">
                {/* SEARCH */}

                <div className="relative flex-1">
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">
                    🔎
                  </span>

                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="ابحث عن معتمر، جواز أو فندق..."
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pr-9 pl-3 text-xs text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-gray-400 focus:bg-white"
                  />
                </div>

                {/* HOTEL */}

                <select
                  value={hotelFilter}
                  onChange={(e) => setHotelFilter(e.target.value)}
                  className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs text-gray-700 outline-none focus:border-gray-400"
                >
                  <option value="all">جميع الفنادق</option>

                  {filterHotels.map((hotel) => (
                    <option key={hotel.hotel?._id} value={hotel.hotel?._id}>
                      {hotel.hotel?.name}
                    </option>
                  ))}
                </select>

                {/* STATUS */}

                <div className="flex rounded-xl bg-gray-100 p-1">
                  <button
                    type="button"
                    onClick={() => setStatusFilter("all")}
                    className={`rounded-lg px-3 py-2 text-[11px] font-medium transition ${
                      statusFilter === "all"
                        ? "bg-white text-gray-900 shadow-sm"
                        : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    الكل
                  </button>

                  <button
                    type="button"
                    onClick={() => setStatusFilter("missing")}
                    className={`rounded-lg px-3 py-2 text-[11px] font-medium transition ${
                      statusFilter === "missing"
                        ? "bg-white text-orange-600 shadow-sm"
                        : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    ناقص
                  </button>

                  <button
                    type="button"
                    onClick={() => setStatusFilter("complete")}
                    className={`rounded-lg px-3 py-2 text-[11px] font-medium transition ${
                      statusFilter === "complete"
                        ? "bg-white text-green-600 shadow-sm"
                        : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    مكتمل
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* =============================================
              LOADING
          ============================================= */}

          {isLoading && (
            <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm">
              <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-gray-200 border-t-gray-800" />

              <p className="text-xs text-gray-500">جاري تحميل البيانات...</p>
            </div>
          )}

          {/* =============================================
              FETCHING
          ============================================= */}

          {isFetching && !isLoading && (
            <div className="mb-3 text-center text-[11px] text-gray-400">
              جاري تحديث البيانات...
            </div>
          )}

          {/* =============================================
              HOTELS
          ============================================= */}

          {!isLoading && filteredHotels.length > 0 && (
            <div className="space-y-4">
              {filteredHotels.map((hotel) => (
                <HotelCard
                  key={hotel?.hotel?._id}
                  hotel={hotel}
                  openRoomModal={(hotelData) => setRoomModal(hotelData)}
                  openCustomerModal={(room) => setCustomerModal(room)}
                />
              ))}
            </div>
          )}

          {/* =============================================
              NO FILTER RESULTS
          ============================================= */}

          {!isLoading && data.length > 0 && filteredHotels.length === 0 && (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
              <div className="text-3xl">🔎</div>

              <h3 className="mt-3 text-sm font-semibold text-gray-700">
                لا توجد نتائج
              </h3>

              <p className="mt-1 text-xs text-gray-400">
                جرّب تغيير البحث أو الفلاتر
              </p>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                  setHotelFilter("all");
                }}
                className="mt-4 rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50"
              >
                إعادة ضبط الفلاتر
              </button>
            </div>
          )}

          {/* =============================================
              NO HOTELS
          ============================================= */}

          {!isLoading && data.length === 0 && (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-2xl">
                🏨
              </div>

              <p className="mt-4 text-sm font-medium text-gray-600">
                لا توجد فنادق في هذه الرحلة
              </p>

              <button
                type="button"
                onClick={() => setHotelModal(true)}
                className="mt-4 rounded-xl bg-gray-900 px-4 py-2 text-xs font-medium text-white hover:bg-gray-800"
              >
                + إضافة فندق
              </button>
            </div>
          )}
        </>
      )}

      {/* =================================================
          HOTEL MODAL
      ================================================= */}

      {tripId && hotelModal && (
        <HotelModal
          close={() => setHotelModal(false)}
          refresh={refreshCustomers}
        />
      )}

      {/* =================================================
          ROOM MODAL
      ================================================= */}

      {tripId && roomModal && (
        <RoomModal
          hotel={roomModal}
          close={() => setRoomModal(null)}
          refresh={refreshCustomers}
        />
      )}

      {/* =================================================
          CUSTOMER MODAL
      ================================================= */}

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
