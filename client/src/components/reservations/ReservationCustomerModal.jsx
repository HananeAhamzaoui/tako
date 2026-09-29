import { useEffect, useMemo, useState } from "react";

import { X, Check, Users, Loader2, Search } from "lucide-react";

import Swal from "sweetalert2";

import { useMutation, useQuery } from "@tanstack/react-query";

import api from "../../api";

export default function ReservationCustomerModal({
  open,
  close,
  reservation,
  canEdit = true,
  onSaved,
}) {
  const [selectedCustomers, setSelectedCustomers] = useState([]);

  const [search, setSearch] = useState("");

  // =====================================================
  // LOAD CUSTOMERS OF TRIP
  // =====================================================

  const {
    data: customers = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["reservation-trip-customers", reservation?.tripId],

    queryFn: async () => {
      const tripId =
        typeof reservation?.tripId === "object"
          ? reservation?.tripId?._id
          : reservation?.tripId;

      const response = await api.get(`/reservations/trip/${tripId}/customers`);

      return Array.isArray(response.data) ? response.data : [];
    },

    enabled: open && !!reservation?.tripId,
  });

  // =====================================================
  // INITIAL SELECTION
  // =====================================================

  useEffect(() => {
    if (!open || !reservation) {
      return;
    }

    const assigned = customers
      .filter((customer) => {
        const customerReservationId = customer?.reservationId;

        if (!customerReservationId) {
          return false;
        }

        if (typeof customerReservationId === "object") {
          return String(customerReservationId?._id) === String(reservation._id);
        }

        return String(customerReservationId) === String(reservation._id);
      })
      .map((customer) => customer._id);

    setSelectedCustomers(assigned);
  }, [open, reservation, customers]);

  // =====================================================
  // FILTER
  // =====================================================

  const filteredCustomers = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) {
      return customers;
    }

    return customers.filter((customer) => {
      const name = [
        customer.arFirstName,
        customer.arLastName,
        customer.frFirstName,
        customer.frLastName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return name.includes(value);
    });
  }, [customers, search]);

  // =====================================================
  // GET RESERVATION ID
  // =====================================================

  const getReservationId = (customer) => {
    const value = customer?.reservationId;

    if (!value) {
      return null;
    }

    if (typeof value === "object") {
      return value?._id || null;
    }

    return value;
  };

  // =====================================================
  // TOGGLE CUSTOMER
  // =====================================================

  const toggleCustomer = (customer) => {
    // No update permission
    if (!canEdit) {
      return;
    }

    const isSelected = selectedCustomers.includes(customer._id);

    if (isSelected) {
      setSelectedCustomers((prev) => prev.filter((id) => id !== customer._id));

      return;
    }

    // Already assigned to another reservation
    const assignedReservationId = getReservationId(customer);

    if (
      assignedReservationId &&
      String(assignedReservationId) !== String(reservation._id)
    ) {
      return;
    }

    // Capacity check
    const capacity = Number(reservation?.room?.capacity) || 0;

    if (selectedCustomers.length >= capacity) {
      Swal.fire({
        icon: "warning",
        title: "الغرفة ممتلئة",
        text: `سعة الغرفة هي ${capacity} أشخاص فقط`,
        confirmButtonText: "حسناً",
      });

      return;
    }

    setSelectedCustomers((prev) => [...prev, customer._id]);
  };

  // =====================================================
  // SAVE
  // =====================================================

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!canEdit) {
        return;
      }

      const currentlyAssigned = customers.filter((customer) => {
        const customerReservationId = getReservationId(customer);

        return String(customerReservationId || "") === String(reservation._id);
      });

      const currentlyAssignedIds = currentlyAssigned.map(
        (customer) => customer._id,
      );

      // Customers to assign
      const toAssign = selectedCustomers.filter(
        (id) => !currentlyAssignedIds.includes(id),
      );

      // Customers to remove
      const toRemove = currentlyAssignedIds.filter(
        (id) => !selectedCustomers.includes(id),
      );

      // =================================================
      // ASSIGN
      // =================================================

      for (const customerId of toAssign) {
        await api.post(`/reservations/${reservation._id}/customers`, {
          customerId,
        });
      }

      // =================================================
      // REMOVE
      // =================================================

      for (const customerId of toRemove) {
        await api.delete(
          `/reservations/${reservation._id}/customers/${customerId}`,
        );
      }
    },

    onSuccess: async () => {
      await Swal.fire({
        icon: "success",
        title: "تم الحفظ",
        text: "تم تحديث نزلاء الحجز بنجاح",
        confirmButtonText: "حسناً",
        timer: 1500,
        showConfirmButton: false,
      });

      await onSaved?.();

      close();
    },

    onError: (error) => {
      console.error(
        "SAVE RESERVATION CUSTOMERS ERROR:",
        error.response?.data || error.message,
      );

      Swal.fire({
        icon: "error",
        title: "خطأ",
        text: error?.response?.data?.message || "حدث خطأ أثناء تحديث النزلاء",
        confirmButtonText: "حسناً",
      });
    },
  });

  // =====================================================
  // CLOSE
  // =====================================================

  if (!open || !reservation) {
    return null;
  }

  const selectedCount = selectedCustomers.length;

  const capacity = Number(reservation.room?.capacity) || 0;

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div
      className="
        fixed
        inset-0
        z-[100]
        flex
        items-center
        justify-center
        bg-black/50
        p-4
      "
      dir="rtl"
    >
      <div
        className="
          w-full
          max-w-2xl
          overflow-hidden
          rounded-2xl
          bg-white
          shadow-2xl
        "
      >
        {/* ================================================= */}
        {/* HEADER */}
        {/* ================================================= */}

        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-xl font-bold text-gray-800">نزلاء الحجز</h2>

            <p className="mt-1 text-sm text-gray-500">
              {reservation.hotel?.name || "الفندق"} — غرفة{" "}
              {reservation.room?.number}
            </p>
          </div>

          <button
            type="button"
            onClick={close}
            disabled={saveMutation.isPending}
            className="
              rounded-lg
              p-2
              text-gray-500
              transition
              hover:bg-gray-100
              hover:text-gray-800
              disabled:opacity-50
            "
          >
            <X size={22} />
          </button>
        </div>

        {/* ================================================= */}
        {/* CAPACITY */}
        {/* ================================================= */}

        <div className="border-b bg-gray-50 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users size={20} className="text-gray-600" />

              <span className="font-medium text-gray-700">عدد النزلاء</span>
            </div>

            <div
              className={`
                rounded-full
                px-3 py-1
                text-sm
                font-bold

                ${
                  selectedCount >= capacity
                    ? "bg-red-100 text-red-700"
                    : "bg-green-100 text-green-700"
                }
              `}
            >
              {selectedCount} / {capacity}
            </div>
          </div>
        </div>

        {/* ================================================= */}
        {/* SEARCH */}
        {/* ================================================= */}

        <div className="px-6 pt-5">
          <div className="relative">
            <Search
              size={19}
              className="
                absolute
                right-3
                top-1/2
                -translate-y-1/2
                text-gray-400
              "
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="البحث عن مسافر..."
              className="
                w-full
                rounded-xl
                border
                border-gray-200
                py-3
                pr-10
                pl-4
                outline-none
                transition
                focus:border-gray-400
              "
            />
          </div>
        </div>

        {/* ================================================= */}
        {/* CUSTOMERS */}
        {/* ================================================= */}

        <div className="max-h-[420px] overflow-y-auto px-6 py-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2
                size={30}
                className="
                  animate-spin
                  text-gray-500
                "
              />
            </div>
          ) : isError ? (
            <div className="py-12 text-center text-red-500">
              تعذر تحميل المسافرين
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="py-12 text-center text-gray-500">
              لا يوجد مسافرون
            </div>
          ) : (
            <div className="space-y-2">
              {filteredCustomers.map((customer) => {
                const isSelected = selectedCustomers.includes(customer._id);

                const assignedReservationId = getReservationId(customer);

                const assignedToAnotherReservation =
                  !!assignedReservationId &&
                  String(assignedReservationId) !== String(reservation._id);

                const fullName =
                  [customer.arFirstName, customer.arLastName]
                    .filter(Boolean)
                    .join(" ") ||
                  [customer.frFirstName, customer.frLastName]
                    .filter(Boolean)
                    .join(" ") ||
                  "بدون اسم";

                return (
                  <button
                    key={customer._id}
                    type="button"
                    disabled={
                      !canEdit ||
                      saveMutation.isPending ||
                      assignedToAnotherReservation
                    }
                    onClick={() => toggleCustomer(customer)}
                    className={`
                        flex
                        w-full
                        items-center
                        gap-3
                        rounded-xl
                        border
                        p-4
                        text-right
                        transition

                        ${
                          isSelected
                            ? "border-green-300 bg-green-50"
                            : assignedToAnotherReservation
                              ? "cursor-not-allowed border-gray-100 bg-gray-50 opacity-50"
                              : !canEdit
                                ? "cursor-default border-gray-200 bg-gray-50"
                                : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
                        }
                      `}
                  >
                    {/* CHECKBOX */}

                    <div
                      className={`
                          flex
                          h-6
                          w-6
                          shrink-0
                          items-center
                          justify-center
                          rounded-md
                          border

                          ${
                            isSelected
                              ? "border-green-600 bg-green-600 text-white"
                              : "border-gray-300 bg-white"
                          }
                        `}
                    >
                      {isSelected && <Check size={16} />}
                    </div>

                    {/* CUSTOMER */}

                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-gray-800">
                        {fullName}
                      </div>

                      {customer.frFirstName || customer.frLastName ? (
                        <div className="mt-1 text-xs text-gray-400">
                          {[customer.frFirstName, customer.frLastName]
                            .filter(Boolean)
                            .join(" ")}
                        </div>
                      ) : null}

                      {assignedToAnotherReservation && (
                        <div className="mt-1 text-xs text-orange-600">
                          مرتبط بحجز آخر
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* ================================================= */}
        {/* FOOTER */}
        {/* ================================================= */}

        <div className="flex items-center justify-between border-t bg-gray-50 px-6 py-4">
          <div className="text-sm text-gray-500">
            تم اختيار{" "}
            <span className="font-bold text-gray-800">{selectedCount}</span> من{" "}
            <span className="font-bold text-gray-800">{capacity}</span>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={close}
              disabled={saveMutation.isPending}
              className="
                rounded-xl
                border
                border-gray-200
                bg-white
                px-5
                py-2.5
                font-medium
                text-gray-700
                transition
                hover:bg-gray-100
                disabled:opacity-50
              "
            >
              إلغاء
            </button>

            {/* SAVE ONLY WITH UPDATE PERMISSION */}

            {canEdit && (
              <button
                type="button"
                onClick={() => saveMutation.mutate()}
                disabled={saveMutation.isPending}
                className="
                  flex
                  items-center
                  gap-2
                  rounded-xl
                  bg-black
                  px-5
                  py-2.5
                  font-medium
                  text-white
                  transition
                  hover:bg-gray-800
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                {saveMutation.isPending && (
                  <Loader2 size={18} className="animate-spin" />
                )}
                حفظ
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
