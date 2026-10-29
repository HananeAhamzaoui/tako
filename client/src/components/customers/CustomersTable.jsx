import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import CustomerModal from "./CustomerModal";
import CustomerTripRoomModal from "./CustomerTripRoomModal";
import DocumentStatus from "./DocumentStatus";
import DocumentPreview from "./DocumentPreview";

import FilterableHeader from "./customersTable/FilterableHeader";
import CustomerTableRow from "./customersTable/CustomerTableRow";

import useCustomerTableFilters from "./hooks/useCustomerTableFilters";
import useCustomerTableSorting from "./hooks/useCustomerTableSorting";
import useCustomerTableSelection from "./hooks/useCustomerTableSelection";
import useCustomerTableActions from "./hooks/useCustomerTableActions";

import {
  getCustomerPermissions,
} from "./hooks/useCustomers";

import {
  getColumnValue,
  getCustomerTableRowData,
} from "./utils/customerTableValues";

import {
  getRoomColors,
  getRoomStats,
  getLastCustomerIndexByRoom,
} from "./utils/customerTableRoom";

export default function CustomersTable({
  customers = [],
  allCustomers = [],
  onInfo,

  selectedCustomerIds = [],
  selectableCustomerIds = [],
  onToggleSelect,
  onSelectAll,
  onClearSelection,

  hasPermission,
}) {
  const queryClient = useQueryClient();

  // =====================================================
  // CUSTOMER / ROOM STATE
  // =====================================================

  const [activeCustomer, setActiveCustomer] = useState(null);
  const [activeCustomerRoom, setActiveCustomerRoom] = useState(null);

  const [showEditModal, setShowEditModal] = useState(false);

  const [showTripRoomModal, setShowTripRoomModal] =
    useState(false);

  const [loadingInfoCustomerId, setLoadingInfoCustomerId] =
    useState(null);

  const [deletingCustomerId, setDeletingCustomerId] =
    useState(null);

  const [addCustomerRoom, setAddCustomerRoom] =
    useState(null);

  const [preview, setPreview] = useState(null);

  // =====================================================
  // FILTERS
  // =====================================================

  const {
    columnFilters,
    setColumnFilter,
    clearAllFilters,
    activeFilterCount,
  } = useCustomerTableFilters();

  // =====================================================
  // SORTING
  // =====================================================

  const {
    sortConfig,
    toggleSort,
    resetSort,
    hasActiveSort,
  } = useCustomerTableSorting();

  // =====================================================
  // SELECTION
  // =====================================================

  const {
    selectedSet,
    selectableSet,
    allVisibleSelected,
    handleToggleSelect,
    handleSelectAll,
  } = useCustomerTableSelection({
    selectedCustomerIds,
    selectableCustomerIds,
    onToggleSelect,
    onSelectAll,
    onClearSelection,
  });

  // =====================================================
  // ACTIONS
  // =====================================================

  const {
    openEdit,
    openTripRoom,
    deleteCustomer,
  } = useCustomerTableActions({
    hasPermission,
    selectedCustomerIds,
    onToggleSelect,
    queryClient,

    activeCustomer,
    setActiveCustomer,

    setActiveCustomerRoom,

    setShowEditModal,

    loadingInfoCustomerId,
    setLoadingInfoCustomerId,

    setShowTripRoomModal,

    deletingCustomerId,
    setDeletingCustomerId,
  });

  // =====================================================
  // ADD CUSTOMER
  // =====================================================

  const canCreateCustomer =
    hasPermission?.("customers.create");

  const openAddCustomer = (room, tripId) => {
    if (!room || !canCreateCustomer) return;

    setAddCustomerRoom({
      room,
      tripId,
    });
  };

  const closeAddCustomer = () => {
    setAddCustomerRoom(null);
  };

  // =====================================================
  // DOCUMENT PREVIEW
  // =====================================================

  const openPreview = (type, image) => {
    if (!image) return;

    setPreview({
      type,
      image,
    });
  };

  const closePreview = () => {
    setPreview(null);
  };

  // =====================================================
  // FILTER + SORT
  // =====================================================

  const filteredAndSortedCustomers = useMemo(() => {
    let result = [...customers];

    // ---------------------------------------------------
    // FILTER
    // ---------------------------------------------------

    Object.entries(columnFilters).forEach(
      ([key, value]) => {
        const filter = String(value || "")
          .trim()
          .toLowerCase();

        if (!filter) return;

        result = result.filter((item) => {
          const columnValue = getColumnValue(
            item,
            key,
          );

          return String(columnValue ?? "")
            .toLowerCase()
            .includes(filter);
        });
      },
    );

    // ---------------------------------------------------
    // SORT
    // ---------------------------------------------------

    if (
      !sortConfig.key ||
      !sortConfig.direction
    ) {
      return result;
    }

    const key = sortConfig.key;

    const direction =
      sortConfig.direction === "asc"
        ? 1
        : -1;

    result.sort((a, b) => {
      const valueA = getColumnValue(a, key);
      const valueB = getColumnValue(b, key);

      const emptyA =
        valueA === null ||
        valueA === undefined ||
        String(valueA).trim() === "";

      const emptyB =
        valueB === null ||
        valueB === undefined ||
        String(valueB).trim() === "";

      if (emptyA && emptyB) return 0;

      if (emptyA) return 1;

      if (emptyB) return -1;

      if (
        typeof valueA === "number" &&
        typeof valueB === "number"
      ) {
        return (
          (valueA - valueB) *
          direction
        );
      }

      if (key === "passportExpiry") {
        const dateA = new Date(valueA);
        const dateB = new Date(valueB);

        const timeA = dateA.getTime();
        const timeB = dateB.getTime();

        if (
          !Number.isNaN(timeA) &&
          !Number.isNaN(timeB)
        ) {
          return (
            (timeA - timeB) *
            direction
          );
        }
      }

      return (
        String(valueA).localeCompare(
          String(valueB),
          "ar",
          {
            numeric: true,
            sensitivity: "base",
          },
        ) * direction
      );
    });

    return result;
  }, [
    customers,
    columnFilters,
    sortConfig,
  ]);

  // =====================================================
  // TABLE STATE
  // =====================================================

  const resetTable = () => {
    clearAllFilters();
    resetSort();
  };

  const hasTableState =
    activeFilterCount > 0 ||
    hasActiveSort;

  const showAddRoomRows =
    !hasTableState;

  // =====================================================
  // ROOM COLORS
  // =====================================================

  const roomColorMap = useMemo(() => {
    return getRoomColors(
      filteredAndSortedCustomers,
    );
  }, [filteredAndSortedCustomers]);

  const roomStats = useMemo(() => {
    return getRoomStats(allCustomers);
  }, [allCustomers]);

  const lastCustomerIndexByRoom =
    useMemo(() => {
      return getLastCustomerIndexByRoom(
        filteredAndSortedCustomers,
      );
    }, [filteredAndSortedCustomers]);

  // =====================================================
  // EMPTY TABLE
  // =====================================================

  if (!customers.length) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
        <div>
          <div className="mb-3 text-lg font-semibold text-slate-700">
            لا يوجد معتمرون
          </div>

          <div className="text-sm text-slate-500">
            لا توجد بيانات لعرضها حاليا
          </div>
        </div>
      </div>
    );
  }

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="space-y-4">
      {/* =================================================
          TABLE CONTAINER
      ================================================= */}

      <div
        className="
          overflow-hidden
          rounded-2xl
          border
          border-slate-200
          bg-white
          shadow-[0_8px_30px_rgba(15,23,42,0.06)]
        "
      >
        {/* TOP ACCENT */}

        <div className="h-1 bg-gradient-to-l from-blue-600 via-indigo-500 to-orange-400" />

        {/* TABLE SCROLL AREA */}

        <div className="overflow-x-auto">
          <table
            className="
              w-max
              min-w-full
              table-auto
              border-collapse
              text-sm
            "
          >
            <thead>
              <tr
                className="
                  border-b
                  border-slate-200
                  bg-slate-50/95
                "
              >
                {/* SELECT */}

                <th
                  className="
                    sticky
                    right-0
                    z-30
                    min-w-[52px]
                    border-l
                    border-slate-200
                    bg-slate-50
                    px-3
                    py-4
                    text-right
                    shadow-[-4px_0_8px_rgba(15,23,42,0.03)]
                  "
                >
                  {selectableCustomerIds.length > 0 && (
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={handleSelectAll}
                      className="
                        h-4
                        w-4
                        cursor-pointer
                        rounded
                        border-slate-300
                        text-blue-600
                        accent-blue-600
                        transition
                        focus:ring-2
                        focus:ring-blue-200
                      "
                    />
                  )}
                </th>

                {/* ARABIC FIRST NAME */}

                <FilterableHeader
                  label="الاسم الشخصي بالعربية"
                  filterKey="arabicFirstName"
                  filterValue={
                    columnFilters.arabicFirstName || ""
                  }
                  onFilterChange={setColumnFilter}
                  onSort={toggleSort}
                  sortConfig={sortConfig}
                />

                {/* ARABIC LAST NAME */}

                <FilterableHeader
                  label="اسم العائلة بالعربية"
                  filterKey="arabicLastName"
                  filterValue={
                    columnFilters.arabicLastName || ""
                  }
                  onFilterChange={setColumnFilter}
                  onSort={toggleSort}
                  sortConfig={sortConfig}
                />

                {/* FRENCH FIRST NAME */}

                <FilterableHeader
                  label="الاسم الشخصي بالفرنسية"
                  filterKey="frenchFirstName"
                  filterValue={
                    columnFilters.frenchFirstName || ""
                  }
                  onFilterChange={setColumnFilter}
                  onSort={toggleSort}
                  sortConfig={sortConfig}
                />

                {/* FRENCH LAST NAME */}

                <FilterableHeader
                  label="اسم العائلة بالفرنسية"
                  filterKey="frenchLastName"
                  filterValue={
                    columnFilters.frenchLastName || ""
                  }
                  onFilterChange={setColumnFilter}
                  onSort={toggleSort}
                  sortConfig={sortConfig}
                />

                {/* PASSPORT */}

                <FilterableHeader
                  label="رقم الجواز"
                  filterKey="passport"
                  filterValue={
                    columnFilters.passport || ""
                  }
                  onFilterChange={setColumnFilter}
                  onSort={toggleSort}
                  sortConfig={sortConfig}
                />

                {/* PASSPORT EXPIRY */}

                <FilterableHeader
                  label="تاريخ انتهاء الجواز"
                  filterKey="passportExpiry"
                  filterValue={
                    columnFilters.passportExpiry || ""
                  }
                  onFilterChange={setColumnFilter}
                  onSort={toggleSort}
                  sortConfig={sortConfig}
                />

                {/* CLIENT */}

                <FilterableHeader
                  label="العميل - الهاتف"
                  filterKey="client"
                  filterValue={
                    columnFilters.client || ""
                  }
                  onFilterChange={setColumnFilter}
                  onSort={toggleSort}
                  sortConfig={sortConfig}
                />

                {/* ACCOUNT */}

                <FilterableHeader
                  label="الحساب - الهاتف"
                  filterKey="account"
                  filterValue={
                    columnFilters.account || ""
                  }
                  onFilterChange={setColumnFilter}
                  onSort={toggleSort}
                  sortConfig={sortConfig}
                />

                {/* ROOM CAPACITY */}

                <FilterableHeader
                  label="سعة الغرفة"
                  filterKey="roomCapacity"
                  filterValue={
                    columnFilters.roomCapacity || ""
                  }
                  onFilterChange={setColumnFilter}
                  onSort={toggleSort}
                  sortConfig={sortConfig}
                />

                {/* RELATION */}

                <FilterableHeader
                  label="العلاقة"
                  filterKey="relation"
                  filterValue={
                    columnFilters.relation || ""
                  }
                  onFilterChange={setColumnFilter}
                  onSort={toggleSort}
                  sortConfig={sortConfig}
                />

                {/* HOTEL */}

                <FilterableHeader
                  label="الفندق"
                  filterKey="hotel"
                  filterValue={
                    columnFilters.hotel || ""
                  }
                  onFilterChange={setColumnFilter}
                  onSort={toggleSort}
                  sortConfig={sortConfig}
                />

                {/* PROGRAM */}

                <FilterableHeader
                  label="البرنامج"
                  filterKey="program"
                  filterValue={columnFilters.program || ""}
                  onFilterChange={setColumnFilter}
                  onSort={toggleSort}
                  sortConfig={sortConfig}
                />

                {/* NOTES */}

                <FilterableHeader
                  label="الملاحظات"
                  filterKey="notes"
                  filterValue={
                    columnFilters.notes || ""
                  }
                  onFilterChange={setColumnFilter}
                  onSort={toggleSort}
                  sortConfig={sortConfig}
                />

                {/* VISA */}

                <FilterableHeader
                  label="التأشيرة"
                  filterKey="visa"
                  filterValue={
                    columnFilters.visa || ""
                  }
                  onFilterChange={setColumnFilter}
                  onSort={toggleSort}
                  sortConfig={sortConfig}
                  filterType="select"
                  options={[
                    "غير مطلوبة",
                    "تم إصدار التأشيرة",
                    "في انتظار التأشيرة",
                  ]}
                />

                {/* TICKET */}

                <FilterableHeader
                  label="التذكرة"
                  filterKey="ticket"
                  filterValue={
                    columnFilters.ticket || ""
                  }
                  onFilterChange={setColumnFilter}
                  onSort={toggleSort}
                  sortConfig={sortConfig}
                  filterType="select"
                  options={[
                    "غير مطلوبة",
                    "تم إصدار التذكرة",
                    "في انتظار التذكرة",
                  ]}
                />

                {/* ACTIONS */}

                <th
                  className="
                    min-w-[120px]
                    border-r
                    border-slate-200
                    px-4
                    py-4
                    text-right
                    font-bold
                    text-slate-700
                  "
                >
                  الإجراءات
                </th>
              </tr>
            </thead>

            <tbody className="font-semibold">
              {/* =================================================
                  NO FILTER RESULTS
              ================================================= */}

              {filteredAndSortedCustomers.length === 0 ? (
                <tr>
                  <td
                    colSpan={16}
                    className="
                      border-t
                      border-slate-100
                      px-6
                      py-14
                      text-center
                    "
                  >
                    <div
                      className="
                        mx-auto
                        max-w-md
                        rounded-xl
                        border
                        border-dashed
                        border-slate-200
                        bg-slate-50/70
                        px-6
                        py-8
                      "
                    >
                      <div className="text-sm font-medium text-slate-500">
                        لا توجد نتائج مطابقة للفلاتر الحالية
                      </div>

                      <button
                        type="button"
                        onClick={resetTable}
                        className="
                          mt-4
                          rounded-lg
                          border
                          border-slate-200
                          bg-white
                          px-4
                          py-2
                          text-sm
                          font-medium
                          text-slate-700
                          shadow-sm
                          transition
                          hover:border-blue-200
                          hover:bg-blue-50
                          hover:text-blue-700
                        "
                      >
                        إعادة ضبط الفلاتر
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredAndSortedCustomers.map(
                  (item, index) => {
                    const rowData =
                      getCustomerTableRowData({
                        item,
                        index,
                        filteredAndSortedCustomers,
                        roomColorMap,
                        roomStats,
                        lastCustomerIndexByRoom,
                        showAddRoomRows,
                      });

                    return (
                      <CustomerTableRow
                        key={
                          rowData.customerId || index
                        }
                        {...rowData}

                        selected={selectedSet.has(
                          rowData.customerId,
                        )}

                        selectable={selectableSet.has(
                          rowData.customerId,
                        )}

                        canSelect={
                          hasPermission?.(
                            "customers.update",
                          ) ||
                          hasPermission?.(
                            "customers.delete",
                          )
                        }

                        deleting={
                          deletingCustomerId ===
                          rowData.customerId
                        }

                        loadingInfo={
                          loadingInfoCustomerId ===
                          rowData.customerId
                        }

                        onToggleSelect={() =>
                          handleToggleSelect(
                            rowData.customer,
                          )
                        }

                        onEdit={() =>
                          openEdit(
                            rowData.customer,
                            rowData.room,
                          )
                        }

                        onInfo={() =>
                          onInfo?.(
                            rowData.customer,
                          )
                        }

                        onTripRoom={() => openTripRoom(rowData.customer)}

                        onDelete={() =>
                          deleteCustomer(
                            rowData.customer,
                          )
                        }

                        onPreview={openPreview}

                        canCreateCustomer={
                          canCreateCustomer
                        }

                        onAddCustomer={() =>
                          openAddCustomer(
                            rowData.room,
                            rowData.tripId,
                          )
                        }

                        DocumentStatus={
                          DocumentStatus
                        }
                      />
                    );
                  },
                )
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* =====================================================
          FOOTER
      ===================================================== */}

      <div
        className="
          flex
          flex-wrap
          items-center
          justify-between
          gap-3
          rounded-xl
          border
          border-slate-200
          bg-white
          px-4
          py-3
          text-sm
          shadow-sm
        "
      >
        <div className="flex items-center gap-2">
          {activeFilterCount > 0 && (
            <span
              className="
                rounded-full
                bg-blue-50
                px-2.5
                py-1
                text-xs
                font-semibold
                text-blue-700
              "
            >
              {activeFilterCount} فلتر نشط
            </span>
          )}

          {hasActiveSort && (
            <span
              className="
                rounded-full
                bg-slate-100
                px-2.5
                py-1
                text-xs
                font-semibold
                text-slate-600
              "
            >
              ترتيب نشط
            </span>
          )}
        </div>

        <div className="text-slate-500">
          عرض{" "}
          <span className="font-bold text-slate-800">
            {filteredAndSortedCustomers.length}
          </span>{" "}
          من{" "}
          <span className="font-bold text-slate-800">
            {customers.length}
          </span>{" "}
          معتمر
        </div>
      </div>

      {/* =====================================================
          EDIT CUSTOMER
      ===================================================== */}

      {showEditModal &&
        activeCustomer &&
        getCustomerPermissions(
          activeCustomer,
        ).canUpdateCustomer && (
          <CustomerModal
            tripId={
              activeCustomer?.tripId?._id ||
              activeCustomer?.tripId ||
              ""
            }
            room={activeCustomerRoom}
            customer={activeCustomer}
            close={() => {
              setShowEditModal(false);
              setActiveCustomer(null);
              setActiveCustomerRoom(null);
            }}
          />
        )}

      {/* =====================================================
          ADD CUSTOMER TO ROOM
      ===================================================== */}

      {addCustomerRoom && (
        <CustomerModal
          tripId={addCustomerRoom.tripId}
          room={addCustomerRoom.room}
          customer={null}
          close={closeAddCustomer}
        />
      )}

      {/* =====================================================
          TRIP / ROOM
      ===================================================== */}

      {showTripRoomModal && activeCustomer && (
        <CustomerTripRoomModal
          customer={activeCustomer}
          close={() => {
            setShowTripRoomModal(false);
            setActiveCustomer(null);
          }}
        />
      )}

      {/* =====================================================
          DOCUMENT PREVIEW
      ===================================================== */}

      {preview && (
        <DocumentPreview
          type={preview.type}
          image={preview.image}
          onClose={closePreview}
        />
      )}
    </div>
  );
}