// =====================================================
// CUSTOMER DOCUMENT STATUS
// =====================================================

export const getDocumentStatus = (customer) => {
  const passport = customer?.passportId;
  const visa = customer?.visaId;
  const ticket = customer?.ticketId;

  // PASSPORT

  const passportComplete =
    !!passport && !!String(passport.number || "").trim() && !!passport.image;

  // VISA

  const visaRequired = customer?.visaRequired !== false;

  const visaComplete =
    !visaRequired || (!!visa && visa.status === "approved" && !!visa.image);

  // TICKET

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

        // =================================================
        // SORT ROOMS BY ROOM NUMBER
        // =================================================

        rooms.sort((a, b) => {
          const aNumber = String(a?.number || "").trim();
          const bNumber = String(b?.number || "").trim();

          // Try numeric sorting first
          const aNumeric = Number(aNumber);
          const bNumeric = Number(bNumber);

          const aIsNumeric = aNumber !== "" && !Number.isNaN(aNumeric);
          const bIsNumeric = bNumber !== "" && !Number.isNaN(bNumeric);

          if (aIsNumeric && bIsNumeric) {
            return aNumeric - bNumeric;
          }

          // Numeric room numbers come before non-numeric ones
          if (aIsNumeric && !bIsNumeric) {
            return -1;
          }

          if (!aIsNumeric && bIsNumeric) {
            return 1;
          }

          // Alphabetical fallback
          return aNumber.localeCompare(bNumber, "ar", {
            numeric: true,
            sensitivity: "base",
          });
        });

        // =================================================
        // CUSTOMERS
        // =================================================
        //
        // Customers are intentionally NOT sorted here.
        //
        // Their existing order is preserved:
        // first added -> first
        // last added  -> last
        //
        // [...room.customers] is not needed because we are
        // not modifying the customers array.
        //
        // =================================================

        return {
          ...hotel,
          rooms,
        };
      })

      // ===================================================
      // SORT HOTELS
      // ===================================================
      //
      // Normal hotels:
      //   alphabetical by name
      //
      // "في الانتظار":
      //   always second-to-last
      //
      // "بلا سكن":
      //   always last
      //
      // ===================================================

      .sort((a, b) => {
        const aName = String(a?.hotel?.name || "").trim();
        const bName = String(b?.hotel?.name || "").trim();

        const aIsNoHousing = aName === "بلا سكن";
        const bIsNoHousing = bName === "بلا سكن";

        const aIsPending = aName === "في الانتظار";
        const bIsPending = bName === "في الانتظار";

        // -----------------------------------------------
        // بلا سكن = ALWAYS LAST
        // -----------------------------------------------

        if (aIsNoHousing && !bIsNoHousing) {
          return 1;
        }

        if (!aIsNoHousing && bIsNoHousing) {
          return -1;
        }

        // -----------------------------------------------
        // في الانتظار = BEFORE بلا سكن
        // -----------------------------------------------

        if (aIsPending && !bIsPending) {
          return 1;
        }

        if (!aIsPending && bIsPending) {
          return -1;
        }

        // -----------------------------------------------
        // NORMAL HOTELS = ALPHABETICAL
        // -----------------------------------------------

        return aName.localeCompare(bName, "ar", {
          numeric: true,
          sensitivity: "base",
        });
      })
  );
};

// =====================================================
// FILTER HOTELS
// =====================================================

export const filterCustomerHotels = ({
  data = [],
  search = "",
  statusFilter = "all",
  hotelFilter = "all",
}) => {
  const query = String(search || "")
    .trim()
    .toLowerCase();

  return data
    .map((hotelGroup) => {
      const hotel = hotelGroup?.hotel || {};

      const hotelName = String(hotel.name || "").toLowerCase();
      const hotelCity = String(hotel.city || "").toLowerCase();

      // =================================================
      // HOTEL FILTER
      // =================================================

      const hotelMatches =
        hotelFilter === "all" || String(hotel._id) === String(hotelFilter);

      if (!hotelMatches) {
        return null;
      }

      // =================================================
      // NO FILTER
      // =================================================

      if (!query && statusFilter === "all") {
        return {
          ...hotelGroup,
          rooms: Array.isArray(hotelGroup.rooms) ? hotelGroup.rooms : [],
        };
      }

      // =================================================
      // FILTER ROOMS
      // =================================================

      const filteredRooms = (hotelGroup?.rooms || [])
        .map((room) => {
          const roomCustomers = Array.isArray(room?.customers)
            ? room.customers
            : [];

          const roomNumber = String(room?.number || "").toLowerCase();

          const roomType = String(room?.type || "").toLowerCase();

          // =================================================
          // FILTER CUSTOMERS
          // =================================================

          const filteredCustomers = roomCustomers.filter((customer) => {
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
                ? String(customer.passportId?.number || "").toLowerCase()
                : "";

            // =================================================
            // SEARCH
            // =================================================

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

            // =================================================
            // DOCUMENT STATUS
            // =================================================

            const complete = getDocumentStatus(customer).complete;

            if (statusFilter === "complete" && !complete) {
              return false;
            }

            if (statusFilter === "missing" && complete) {
              return false;
            }

            return true;
          });

          return {
            ...room,
            customers: filteredCustomers,
          };
        })

        // =================================================
        // REMOVE EMPTY ROOMS
        // =================================================

        .filter((room) => {
          const roomNumber = String(room?.number || "").toLowerCase();

          const roomType = String(room?.type || "").toLowerCase();

          const roomMatches =
            roomNumber.includes(query) ||
            roomType.includes(query) ||
            hotelName.includes(query) ||
            hotelCity.includes(query);

          if (statusFilter !== "all") {
            return room.customers.length > 0;
          }

          return room.customers.length > 0 || roomMatches;
        });

      // =================================================
      // HOTEL SEARCH
      // =================================================

      const hotelMatchesSearch =
        hotelName.includes(query) || hotelCity.includes(query);

      if (hotelMatchesSearch && statusFilter === "all") {
        return {
          ...hotelGroup,
          rooms: hotelGroup.rooms || [],
        };
      }

      // =================================================
      // FILTER RESULT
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

export const getCustomerStatistics = (data) => {
  let rooms = 0;
  let customers = 0;

  let withoutAccommodation = 0;

  let missingPassports = 0;
  let missingVisas = 0;
  let missingTickets = 0;

  const hotels = Array.isArray(data) ? data.length : 0;

  // ===================================================
  // LOOP HOTELS
  // ===================================================

  (data || []).forEach((hotelGroup) => {
    const hotelRooms = Array.isArray(hotelGroup?.rooms) ? hotelGroup.rooms : [];

    // =================================================
    // ROOMS
    // =================================================

    rooms += hotelRooms.length;

    // =================================================
    // CUSTOMERS
    // =================================================

    hotelRooms.forEach((room) => {
      const roomCustomers = Array.isArray(room?.customers)
        ? room.customers
        : [];

      customers += roomCustomers.length;

      // =================================================
      // CUSTOMER STATISTICS
      // =================================================

      roomCustomers.forEach((customer) => {
        // WITHOUT ACCOMMODATION

        if (customer?.needsHousing === false) {
          withoutAccommodation += 1;
        }

        const passport = customer?.passportId;
        const visa = customer?.visaId;
        const ticket = customer?.ticketId;

        // =================================================
        // PASSPORT
        // =================================================

        const passportComplete =
          !!passport &&
          !!String(passport.number || "").trim() &&
          !!passport.image;

        if (!passportComplete) {
          missingPassports += 1;
        }

        // =================================================
        // VISA
        // =================================================

        if (visa && visa.status === "pending") {
          missingVisas += 1;
        }

        // =================================================
        // TICKET
        // =================================================

        if (ticket && ticket.status === "pending") {
          missingTickets += 1;
        }
      });
    });
  });

  // ===================================================
  // RETURN
  // ===================================================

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
