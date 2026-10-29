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

  const rows = customers.map((item) => {
    const customer = item?.customer || {};
    const hotel = item?.hotel || null;
    const room = item?.room || null;

    const passport = customer?.passportId;
    const visa = customer?.visaId;
    const ticket = customer?.ticketId;

    const {
      sourceName,
      sourcePhone,
      accountPhone,
    } = getCustomerAccountData(customer);

    const responsibleName =
      getCustomerResponsibleName(customer);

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

    const programName =
      customer?.programId?.name ||
      item?.programId?.name ||
      "";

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
        formatCustomerDate(passport?.expiryDate),

      "العميل - الهاتف":
        `${sourceName || ""} ${sourcePhone || ""} `.trim(),

      "الحساب - الهاتف":
        `${responsibleName || ""} ${accountPhone || ""} `.trim(),

      "سعة الغرفة":
        getCustomerRoomCapacity(room) || "",

      "العلاقة":
        getCustomerRoomRelation(room) || "",

      "الفندق":
        getCustomerHotelName(hotel) || "",

      "البرنامج":
        programName,

      "الملاحظات":
        normalizeCustomerNotes(customer).join(" "),

      "التأشيرة":
        visaStatus,

      "التذكرة":
        ticketStatus,

      "التأكيد":
        customer?.confirmed
          ? "مؤكد"
          : "بانتظار التأكيد",
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);

  // =====================================================
  // RTL
  // =====================================================

  worksheet["!rtl"] = true;

  // =====================================================
  // COLUMN WIDTHS
  // =====================================================

  worksheet["!cols"] = [
    { wch: 25 }, // الاسم الشخصي بالعربية
    { wch: 25 }, // اسم العائلة بالعربية
    { wch: 25 }, // الاسم الشخصي بالفرنسية
    { wch: 25 }, // اسم العائلة بالفرنسية
    { wch: 22 }, // رقم الجواز
    { wch: 22 }, // تاريخ انتهاء الجواز
    { wch: 32 }, // العميل - الهاتف
    { wch: 32 }, // الحساب - الهاتف
    { wch: 16 }, // سعة الغرفة
    { wch: 18 }, // العلاقة
    { wch: 28 }, // الفندق
    { wch: 28 }, // البرنامج
    { wch: 40 }, // الملاحظات
    { wch: 24 }, // التأشيرة
    { wch: 24 }, // التذكرة
    { wch: 20 }, // التأكيد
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

  const workbook = XLSX.utils.book_new();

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
    `customers - ${date}.xlsx`
  );
};

export default exportCustomersToExcel;