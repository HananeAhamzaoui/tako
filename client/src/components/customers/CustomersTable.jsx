import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import CustomerModal from "./CustomerModal";
import CustomerInfoModal from "./CustomerInfoModal";
import CustomerTripRoomModal from "./CustomerTripRoomModal";
import DocumentStatus from "./DocumentStatus";
import DocumentPreview from "./DocumentPreview";

import FilterableHeader from "./customersTable/FilterableHeader";
import CustomerTableRow from "./customersTable/CustomerTableRow";
import CustomerTableToolbar from "./customersTable/CustomerTableToolbar";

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
  exportCustomersToExcel,
} from "./utils/customerTableExport";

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

  const [activeCustomer, setActiveCustomer] = useState(null);
  const [activeCustomerRoom, setActiveCustomerRoom] = useState(null);

  const [showEditModal, setShowEditModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);

  const [loadingInfoCustomerId, setLoadingInfoCustomerId] =
    useState(null);

  const [showTripRoomModal, setShowTripRoomModal] =
    useState(false);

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
    clearSort,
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
    selectedCount,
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
    openInfo,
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
    setShowInfoModal,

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
  // EXPORT
  // =====================================================

  const handleExport = () => {
    exportCustomersToExcel(
      filteredAndSortedCustomers,
    );
  };

  // =====================================================
  // EMPTY TABLE
  // =====================================================

  if (!customers.length) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-12 text-center">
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
          TOOLBAR
      ================================================= */}

      <CustomerTableToolbar
        selectableCustomerIds={
          selectableCustomerIds
        }
        selectedCount={selectedCount}
        allVisibleSelected={
          allVisibleSelected
        }
        onSelectAll={handleSelectAll}
        onClearSelection={
          onClearSelection
        }
        activeFilterCount={
          activeFilterCount
        }
        hasActiveSort={hasActiveSort}
        clearSort={clearSort}
        clearAllFilters={
          clearAllFilters
        }
        resetTable={resetTable}
        filteredCount={
          filteredAndSortedCustomers.length
        }
        totalCount={customers.length}
        onExport={handleExport}
      />

      {/* =================================================
          TABLE
      ================================================= */}

      <div className="overflow-x-auto">
        <table className="w-max min-w-full table-auto border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              {/* SELECT */}

              <th className="sticky right-0 z-20 bg-slate-50 px-3 py-3 text-right">
                {selectableCustomerIds.length >
                  0 && (
                    <input
                      type="checkbox"
                      checked={
                        allVisibleSelected
                      }
                      onChange={
                        handleSelectAll
                      }
                      className="h-4 w-4 rounded border-slate-300"
                    />
                  )}
              </th>

              <FilterableHeader
                label="الاسم الشخصي بالعربية"
                filterKey="arabicFirstName"
                filterValue={
                  columnFilters.arabicFirstName ||
                  ""
                }
                onFilterChange={
                  setColumnFilter
                }
                onSort={toggleSort}
                sortConfig={sortConfig}
              />

              <FilterableHeader
                label="اسم العائلة بالعربية"
                filterKey="arabicLastName"
                filterValue={
                  columnFilters.arabicLastName ||
                  ""
                }
                onFilterChange={
                  setColumnFilter
                }
                onSort={toggleSort}
                sortConfig={sortConfig}
              />

              <FilterableHeader
                label="الاسم الشخصي بالفرنسية"
                filterKey="frenchFirstName"
                filterValue={
                  columnFilters.frenchFirstName ||
                  ""
                }
                onFilterChange={
                  setColumnFilter
                }
                onSort={toggleSort}
                sortConfig={sortConfig}
              />

              <FilterableHeader
                label="اسم العائلة بالفرنسية"
                filterKey="frenchLastName"
                filterValue={
                  columnFilters.frenchLastName ||
                  ""
                }
                onFilterChange={
                  setColumnFilter
                }
                onSort={toggleSort}
                sortConfig={sortConfig}
              />

              <FilterableHeader
                label="رقم الجواز"
                filterKey="passport"
                filterValue={
                  columnFilters.passport ||
                  ""
                }
                onFilterChange={
                  setColumnFilter
                }
                onSort={toggleSort}
                sortConfig={sortConfig}
              />

              <FilterableHeader
                label="تاريخ انتهاء الجواز"
                filterKey="passportExpiry"
                filterValue={
                  columnFilters.passportExpiry ||
                  ""
                }
                onFilterChange={
                  setColumnFilter
                }
                onSort={toggleSort}
                sortConfig={sortConfig}
              />

              <FilterableHeader
                label="العميل - الهاتف"
                filterKey="client"
                filterValue={
                  columnFilters.client ||
                  ""
                }
                onFilterChange={
                  setColumnFilter
                }
                onSort={toggleSort}
                sortConfig={sortConfig}
              />

              <FilterableHeader
                label="الحساب - الرقم"
                filterKey="account"
                filterValue={
                  columnFilters.account ||
                  ""
                }
                onFilterChange={
                  setColumnFilter
                }
                onSort={toggleSort}
                sortConfig={sortConfig}
              />

              <FilterableHeader
                label="سعة الغرفة"
                filterKey="roomCapacity"
                filterValue={
                  columnFilters.roomCapacity ||
                  ""
                }
                onFilterChange={
                  setColumnFilter
                }
                onSort={toggleSort}
                sortConfig={sortConfig}
              />

              <FilterableHeader
                label="العلاقة"
                filterKey="relation"
                filterValue={
                  columnFilters.relation ||
                  ""
                }
                onFilterChange={
                  setColumnFilter
                }
                onSort={toggleSort}
                sortConfig={sortConfig}
              />

              <FilterableHeader
                label="الفندق"
                filterKey="hotel"
                filterValue={
                  columnFilters.hotel ||
                  ""
                }
                onFilterChange={
                  setColumnFilter
                }
                onSort={toggleSort}
                sortConfig={sortConfig}
              />

              <FilterableHeader
                label="الملاحظات"
                filterKey="notes"
                filterValue={
                  columnFilters.notes ||
                  ""
                }
                onFilterChange={
                  setColumnFilter
                }
                onSort={toggleSort}
                sortConfig={sortConfig}
              />

              <FilterableHeader
                label="التأشيرة"
                filterKey="visa"
                filterValue={
                  columnFilters.visa ||
                  ""
                }
                onFilterChange={
                  setColumnFilter
                }
                onSort={toggleSort}
                sortConfig={sortConfig}
                filterType="select"
                options={[
                  "غير مطلوبة",
                  "تم إصدار التأشيرة",
                  "في انتظار التأشيرة",
                ]}
              />

              <FilterableHeader
                label="التذكرة"
                filterKey="ticket"
                filterValue={
                  columnFilters.ticket ||
                  ""
                }
                onFilterChange={
                  setColumnFilter
                }
                onSort={toggleSort}
                sortConfig={sortConfig}
                filterType="select"
                options={[
                  "غير مطلوبة",
                  "تم إصدار التذكرة",
                  "في انتظار التذكرة",
                ]}
              />

              <th className="px-3 py-3 text-right">
                الإجراءات
              </th>
            </tr>
          </thead>

          <tbody className="font-semibold">
            {/* =================================================
                NO FILTER RESULTS
            ================================================= */}

            {filteredAndSortedCustomers.length ===
              0 ? (
              <tr>
                <td
                  colSpan={16}
                  className="px-6 py-12 text-center"
                >
                  <div className="text-sm text-slate-500">
                    لا توجد نتائج مطابقة
                    للفلاتر الحالية
                  </div>

                  <button
                    type="button"
                    onClick={resetTable}
                    className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    إعادة ضبط الفلاتر
                  </button>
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
                        rowData.customerId ||
                        index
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
                        openInfo(
                          rowData.customer,
                        )
                      }
                      onTripRoom={() =>
                        openTripRoom(
                          rowData.customer,
                        )
                      }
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

      {/* =====================================================
          FOOTER
      ===================================================== */}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
        <div>
          {activeFilterCount > 0 && (
            <span className="mr-3">
              {activeFilterCount} فلتر نشط
            </span>
          )}

          {hasActiveSort && (
            <span>ترتيب نشط</span>
          )}
        </div>

        <div>
          عرض{" "}
          <span className="font-semibold text-slate-700">
            {
              filteredAndSortedCustomers.length
            }
          </span>{" "}
          من{" "}
          <span className="font-semibold text-slate-700">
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
          CUSTOMER INFO
      ===================================================== */}

      {showInfoModal && activeCustomer && (
        <CustomerInfoModal
          customer={activeCustomer}
          close={() => {
            setShowInfoModal(false);
            setActiveCustomer(null);
          }}
          onInfo={onInfo}
        />
      )}

      {/* =====================================================
          TRIP / ROOM
      ===================================================== */}

      {showTripRoomModal &&
        activeCustomer && (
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