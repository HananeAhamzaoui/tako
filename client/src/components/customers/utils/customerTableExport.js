import * as XLSX from "xlsx";

import {
  getCustomerResponsibleName,
  getCustomerHotelName,
  getCustomerRoomCapacity,
  getCustomerRoomRelation,
  getCustomerAccountData,
  normalizeCustomerNotes,
  formatCustomerDate,
} from "../hooks/useCustomers";

export const exportCustomersToExcel = (
  customers = []
) => {
  if (!customers.length) {
    return;
  }

  const rows = customers.map(
    (item) => {
      const customer =
        item?.customer || {};

      const hotel =
        item?.hotel || null;

      const room =
        item?.room || null;

      const passport =
        customer?.passportId;

      const visa =
        customer?.visaId;

      const ticket =
        customer?.ticketId;

      const {
        sourceName,
        sourcePhone,
        accountPhone,
      } =
        getCustomerAccountData(
          customer
        );

      const responsibleName =
        getCustomerResponsibleName(
          customer
        );

      const passportPending =
        !passport ||
        !String(
          passport?.number || ""
        ).trim() ||
        !passport?.image;

      const visaStatus =
        customer?.visaRequired === false
          ? "غير مطلوبة"
          : visa?.image
            ? "تم إصدار التأشيرة"
            : "في انتظار التأشيرة";

      const ticketStatus =
        customer?.ticketRequired === false
          ? "غير مطلوبة"
          : ticket?.image
            ? "تم إصدار التذكرة"
            : "في انتظار التذكرة";

      return {
        "الاسم الشخصي بالعربية":
          customer?.arFirstName || "",

        "اسم العائلة بالعربية":
          customer?.arLastName || "",

        "الاسم الشخصي بالفرنسية":
          customer?.frFirstName || "",

        "اسم العائلة بالفرنسية":
          customer?.frLastName || "",

        "رقم الجواز":
          passport?.number || "",

        "تاريخ انتهاء الجواز":
          formatCustomerDate(
            passport?.expiryDate
          ),

        "العميل - الهاتف":
          `${sourceName || ""} ${sourcePhone || ""
            }`.trim(),

        "الحساب - الهاتف":
          `${responsibleName || ""} ${accountPhone || ""
            }`.trim(),

        "سعة الغرفة":
          getCustomerRoomCapacity(
            room
          ) || "",

        "العلاقة":
          getCustomerRoomRelation(
            room
          ) || "",

        "الفندق":
          getCustomerHotelName(
            hotel
          ) || "",

        "الملاحظات":
          normalizeCustomerNotes(
            customer
          ).join(" "),

        "التأشيرة":
          visaStatus,

        "التذكرة":
          ticketStatus,

        "التأكيد":
          customer?.confirmed
            ? "مؤكد"
            : "بانتظار التأكيد",

        "الجواز":
          passportPending
            ? "في انتظار الجواز"
            : "مكتمل",
      };
    }
  );

  const worksheet =
    XLSX.utils.json_to_sheet(
      rows
    );

  // =====================================================
  // RTL
  // =====================================================

  worksheet["!rtl"] = true;

  // =====================================================
  // COLUMN WIDTHS
  // =====================================================

  worksheet["!cols"] = [
    { wch: 25 },
    { wch: 25 },
    { wch: 25 },
    { wch: 25 },
    { wch: 22 },
    { wch: 22 },
    { wch: 32 },
    { wch: 32 },
    { wch: 16 },
    { wch: 18 },
    { wch: 28 },
    { wch: 40 },
    { wch: 24 },
    { wch: 24 },
    { wch: 20 },
  ];

  // =====================================================
  // FREEZE HEADER
  // =====================================================

  worksheet["!freeze"] = {
    xSplit: 0,
    ySplit: 1,
  };

  // =====================================================
  // AUTO FILTER
  // =====================================================

  if (rows.length > 0) {
    worksheet["!autofilter"] = {
      ref: worksheet["!ref"],
    };
  }

  // =====================================================
  // WORKBOOK
  // =====================================================

  const workbook =
    XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    "المعتمرون"
  );

  // =====================================================
  // FILE NAME
  // =====================================================

  const date = new Date()
    .toISOString()
    .slice(0, 10);

  XLSX.writeFile(
    workbook,
    `customers-${date}.xlsx`
  );
};

export default exportCustomersToExcel;