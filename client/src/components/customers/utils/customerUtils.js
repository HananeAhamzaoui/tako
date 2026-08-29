// =====================================================
// CUSTOMER DOCUMENT STATUS
// =====================================================

export const getDocumentStatus = (customer) => {
  const passport = customer?.passportId;

  const visa = customer?.visaId;

  const ticket = customer?.ticketId;

  // =====================================================
  // PASSPORT
  // =====================================================

  const passportComplete =
    !!passport && !!String(passport.number || "").trim() && !!passport.image;

  // =====================================================
  // VISA
  // =====================================================

  const visaRequired = customer?.visaRequired !== false;

  const visaComplete =
    !visaRequired || (!!visa && visa.status === "approved" && !!visa.image);

  // =====================================================
  // TICKET
  // =====================================================

  const ticketRequired = customer?.ticketRequired !== false;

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
// SORT HOTELS
// =====================================================

export const sortCustomerHotels = (hotels) => {
  return (
    [...hotels]
      .map((hotel) => {
        const rooms = [...(hotel?.rooms || [])];

        // -----------------------------------------------
        // ROOMS
        // -----------------------------------------------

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

      // -----------------------------------------------
      // HOTELS
      // -----------------------------------------------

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
      })
  );
};

// =====================================================
// FILTER HOTELS
// =====================================================

// =====================================================
// FILTER HOTELS
// =====================================================

export const filterCustomerHotels = ({
  data = [],
  search = "",
  statusFilter = "all",
  hotelFilter = "all",
}) => {
  const query = String(search || "").trim().toLowerCase();

  return data
    .map((hotelGroup) => {
      const hotel = hotelGroup?.hotel || {};

      const hotelName = String(hotel.name || "").toLowerCase();
      const hotelCity = String(hotel.city || "").toLowerCase();

      // =================================================
      // HOTEL FILTER
      // =================================================

      const hotelMatches =
        hotelFilter === "all" ||
        String(hotel._id) === String(hotelFilter);

      if (!hotelMatches) {
        return null;
      }

      // =================================================
      // NO SEARCH / NO STATUS FILTER
      // =================================================
      //
      // IMPORTANT:
      //
      // Keep ALL hotels.
      //
      // Keep ALL rooms returned by the backend.
      //
      // Rooms can have zero customers.
      //
      // =================================================

      if (!query && statusFilter === "all") {
        return {
          ...hotelGroup,

          rooms: Array.isArray(hotelGroup.rooms)
            ? hotelGroup.rooms
            : [],
        };
      }

      // =================================================
      // SEARCH / STATUS FILTER
      // =================================================

      const filteredRooms = (hotelGroup?.rooms || [])
        .map((room) => {
          const customers = Array.isArray(room?.customers)
            ? room.customers
            : [];

          const roomNumber = String(room?.number || "").toLowerCase();
          const roomType = String(room?.type || "").toLowerCase();

          // =================================================
          // FILTER CUSTOMERS
          // =================================================

          const filteredCustomers = customers.filter((customer) => {
            const fullArabicName = `
              ${customer?.arFirstName || ""}
              ${customer?.arLastName || ""}
            `
              .trim()
              .toLowerCase();

            const fullFrenchName = `
              ${customer?.frFirstName || ""}
              ${customer?.frLastName || ""}
            `
              .trim()
              .toLowerCase();

            const passportNumber =
              typeof customer?.passportId === "object"
                ? String(
                    customer.passportId?.number || "",
                  ).toLowerCase()
                : "";

            // ---------------------------------------------
            // SEARCH
            // ---------------------------------------------

            const customerMatches =
              !query ||
              fullArabicName.includes(query) ||
              fullFrenchName.includes(query) ||
              passportNumber.includes(query) ||
              hotelName.includes(query) ||
              hotelCity.includes(query) ||
              roomNumber.includes(query) ||
              roomType.includes(query);

            if (!customerMatches) {
              return false;
            }

            // ---------------------------------------------
            // DOCUMENT STATUS
            // ---------------------------------------------

            const complete =
              getDocumentStatus(customer).complete;

            if (
              statusFilter === "complete" &&
              !complete
            ) {
              return false;
            }

            if (
              statusFilter === "missing" &&
              complete
            ) {
              return false;
            }

            return true;
          });

          return {
            ...room,
            customers: filteredCustomers,
          };
        })
        .filter((room) => {
          /*
           * A room is visible when:
           *
           * 1. It has matching customers
           *
           * OR
           *
           * 2. The search matches the hotel/room itself.
           */

          const roomNumber = String(
            room?.number || "",
          ).toLowerCase();

          const roomType = String(
            room?.type || "",
          ).toLowerCase();

          const roomMatches =
            roomNumber.includes(query) ||
            roomType.includes(query) ||
            hotelName.includes(query) ||
            hotelCity.includes(query);

          if (statusFilter !== "all") {
            return room.customers.length > 0;
          }

          return (
            room.customers.length > 0 ||
            roomMatches
          );
        });

      // =================================================
      // HOTEL MATCHES SEARCH
      // =================================================

      const hotelMatchesSearch =
        hotelName.includes(query) ||
        hotelCity.includes(query);

      // If searching the hotel itself,
      // show the hotel with ALL its rooms.
      if (hotelMatchesSearch && statusFilter === "all") {
        return {
          ...hotelGroup,
          rooms: hotelGroup.rooms || [],
        };
      }

      // =================================================
      // SEARCH / STATUS RESULT
      // =================================================

      if (filteredRooms.length === 0) {
        return null;
      }

      return {
        ...hotelGroup,
        rooms: filteredRooms,
      };
    })
    .filter(Boolean);
};

// =====================================================
// STATISTICS
// =====================================================

// =====================================================
// STATISTICS
// =====================================================

// =====================================================
// STATISTICS
// =====================================================

export const getCustomerStatistics = (data) => {
  let rooms = 0;
  let customers = 0;

  let withoutAccommodation = 0;

  let missingPassports = 0;
  let missingVisas = 0;
  let missingTickets = 0;

  const hotels = Array.isArray(data) ? data.length : 0;

  // =====================================================
  // LOOP HOTELS
  // =====================================================

  (data || []).forEach((hotelGroup) => {
    const hotel = hotelGroup?.hotel || {};

    const hotelRooms = Array.isArray(hotelGroup?.rooms)
      ? hotelGroup.rooms
      : [];

    // ===================================================
    // CHECK "بلا سكن" HOTEL
    // ===================================================

    const hotelName = String(hotel?.name || "")
      .trim()
      .replace(/\s+/g, " ");

    const isWithoutAccommodationHotel =
      hotelName === "بلا سكن" ||
      hotelName === "بلاسكن";

    // ===================================================
    // ROOMS
    // ===================================================

    rooms += hotelRooms.length;

    // ===================================================
    // CUSTOMERS
    // ===================================================

    hotelRooms.forEach((room) => {
      const roomCustomers = Array.isArray(room?.customers)
        ? room.customers
        : [];

      customers += roomCustomers.length;

      // ================================================
      // WITHOUT ACCOMMODATION
      // ================================================

      if (isWithoutAccommodationHotel) {
        withoutAccommodation += roomCustomers.length;
      }

      // ================================================
      // DOCUMENT STATISTICS
      // ================================================

      roomCustomers.forEach((customer) => {
        const status = getDocumentStatus(customer);

        // ----------------------------------------------
        // PASSPORT
        // ----------------------------------------------

        if (!status.passportComplete) {
          missingPassports += 1;
        }

        // ----------------------------------------------
        // VISA
        // ----------------------------------------------

        if (!status.visaComplete) {
          missingVisas += 1;
        }

        // ----------------------------------------------
        // TICKET
        // ----------------------------------------------

        if (!status.ticketComplete) {
          missingTickets += 1;
        }
      });
    });
  });

  // =====================================================
  // RETURN
  // =====================================================

  return {
    hotels,
    rooms,
    customers,

    withoutAccommodation,

    missingPassports,
    missingVisas,
    missingTickets,
  };
};

// =====================================================
// UNIQUE HOTELS
// =====================================================

export const getUniqueHotels = (data) => {
  const seen = new Set();

  return data.filter((hotel) => {
    const id = hotel?.hotel?._id;

    if (!id || seen.has(String(id))) {
      return false;
    }

    seen.add(String(id));

    return true;
  });
};
