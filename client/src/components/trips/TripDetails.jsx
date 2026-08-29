import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Plane,
  Users,
  FileText,
  Pencil,
  ArrowLeft,
  X,
  Image as ImageIcon,
} from "lucide-react";

import api from "../../api";

// =====================================================
// IMAGE URL
// =====================================================

const getImageUrl = (image) => {
  if (!image) {
    return "";
  }

  // Already a complete URL
  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  const baseURL = api.defaults.baseURL || "";

  // Example:
  // http://localhost:5000/api
  // becomes:
  // http://localhost:5000
  const backendURL = baseURL.replace(/\/api\/?$/, "");

  return `${backendURL}${image.startsWith("/") ? image : `/${image}`}`;
};

// =====================================================
// FORMAT DATE
// =====================================================

const formatDateTime = (date) => {
  if (!date) return "—";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "—";
  }

  return value.toLocaleString("ar-MA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// =====================================================
// DURATION
// =====================================================

const getTripDuration = (startDate, endDate) => {
  if (!startDate || !endDate) {
    return {
      days: 0,
      nights: 0,
    };
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return {
      days: 0,
      nights: 0,
    };
  }

  const difference = end.getTime() - start.getTime();

  if (difference <= 0) {
    return {
      days: 0,
      nights: 0,
    };
  }

  const totalHours = difference / (1000 * 60 * 60);

  const nights = Math.ceil(totalHours / 24);
  const days = Math.max(1, nights + 1);

  return {
    days,
    nights,
  };
};

// =====================================================
// LABELS
// =====================================================

const getProgramLabel = (count) => {
  if (count === 0) return "برنامج";
  if (count === 1) return "برنامج";
  if (count === 2) return "برنامجان";
  if (count >= 3 && count <= 10) return "برامج";

  return "برنامج";
};

const getSeatLabel = (count) => {
  if (count === 0) return "مقعد";
  if (count === 1) return "مقعد";
  if (count === 2) return "مقعدان";
  if (count >= 3 && count <= 10) return "مقاعد";

  return "مقعد";
};

const getDayLabel = (count) => {
  if (count === 1) return "يوم";
  if (count === 2) return "يومان";

  return "أيام";
};

const getNightLabel = (count) => {
  if (count === 1) return "ليلة";
  if (count === 2) return "ليلتان";

  return "ليالٍ";
};

// =====================================================
// PROGRAM TYPE STYLES
// =====================================================

const programTypeStyles = {
  عادي: "bg-gray-100 text-gray-700",
  برومو: "bg-amber-100 text-amber-700",
  "برومو ثاني": "bg-orange-100 text-orange-700",
  "برومو ثالث": "bg-red-100 text-red-700",
};

// =====================================================
// COMPONENT
// =====================================================

export default function TripDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  // =====================================================
  // IMAGE POPUP STATE
  // =====================================================

  const [previewImage, setPreviewImage] = useState(null);

  // =====================================================
  // GET TRIP
  // =====================================================

  const {
    data: trip,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["trip", id],

    queryFn: async () => {
      const response = await api.get(`/trips/${id}`);

      return response?.data;
    },

    enabled: !!id,
  });

  // =====================================================
  // BACK
  // =====================================================

  const handleBack = () => {
    navigate("/trips");
  };

  // =====================================================
  // EDIT
  // =====================================================

  const handleEdit = () => {
    navigate("/trips", {
      state: {
        editTrip: trip,
      },
    });
  };

  // =====================================================
  // PROGRAMS
  // =====================================================

  const programs = useMemo(() => {
    if (!Array.isArray(trip?.programs)) {
      return [];
    }

    return trip.programs
      .slice()
      .sort((a, b) => Number(a?.number || 0) - Number(b?.number || 0));
  }, [trip?.programs]);

  const programCount = programs.length;

  // =====================================================
  // SEATS
  // =====================================================

  const bookedSeats = Number(trip?.bookedSeats || 0);

  // =====================================================
  // DURATION
  // =====================================================

  const duration = getTripDuration(trip?.startDate, trip?.endDate);

  // =====================================================
  // LOADING
  // =====================================================

  if (isLoading) {
    return (
      <div dir="rtl" className="p-6">
        <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
            <Clock3 size={22} className="animate-pulse text-gray-400" />
          </div>

          <p className="mt-4 text-sm font-medium text-gray-500">
            جاري تحميل الرحلة...
          </p>
        </div>
      </div>
    );
  }

  // =====================================================
  // ERROR / NOT FOUND
  // =====================================================

  if (isError || !trip) {
    console.error("Trip details error:", error);

    return (
      <div dir="rtl" className="p-6">
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
            <FileText size={22} className="text-gray-400" />
          </div>

          <p className="mt-4 text-lg font-semibold text-gray-700">
            الرحلة غير موجودة
          </p>

          <p className="mt-2 text-sm text-gray-400">
            تعذر العثور على الرحلة المطلوبة.
          </p>

          <button
            type="button"
            onClick={handleBack}
            className="mt-5 rounded-xl bg-[#D4A017] px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
          >
            العودة إلى الرحلات
          </button>
        </div>
      </div>
    );
  }

  // =====================================================
  // UI
  // =====================================================

  return (
    <>
      <div dir="rtl" className="space-y-6 p-6">
        {/* =================================================
            HEADER
        ================================================= */}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-50"
            >
              <ArrowRight size={18} />
            </button>

            <div>
              <h1 className="text-2xl font-bold text-gray-800">
                {trip?.name || "رحلة بدون اسم"}
              </h1>

              <p className="mt-1 text-sm text-gray-500">تفاصيل الرحلة</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleEdit}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4A017] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:opacity-90"
          >
            <Pencil size={16} />
            تعديل الرحلة
          </button>
        </div>

        {/* =================================================
            MAIN STATISTICS
        ================================================= */}

        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {/* PROGRAMS */}

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-400">البرامج</p>

                <p className="mt-2 text-2xl font-bold text-gray-800">
                  {programCount}
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  {getProgramLabel(programCount)}
                </p>
              </div>

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100 text-gray-500">
                <FileText size={20} />
              </div>
            </div>
          </div>

          {/* SEATS */}

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-400">المقاعد المحجوزة</p>

                <p className="mt-2 text-2xl font-bold text-gray-800">
                  {bookedSeats}
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  {getSeatLabel(bookedSeats)}
                </p>
              </div>

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100 text-gray-500">
                <Users size={20} />
              </div>
            </div>
          </div>

          {/* DAYS */}

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-400">مدة الرحلة</p>

                <p className="mt-2 text-2xl font-bold text-gray-800">
                  {duration.days || "—"}
                </p>

                {duration.days > 0 && (
                  <p className="mt-1 text-xs text-gray-400">
                    {getDayLabel(duration.days)}
                  </p>
                )}
              </div>

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100 text-gray-500">
                <CalendarDays size={20} />
              </div>
            </div>
          </div>

          {/* NIGHTS */}

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-400">الإقامة</p>

                <p className="mt-2 text-2xl font-bold text-gray-800">
                  {duration.nights || "—"}
                </p>

                {duration.nights > 0 && (
                  <p className="mt-1 text-xs text-gray-400">
                    {getNightLabel(duration.nights)}
                  </p>
                )}
              </div>

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100 text-gray-500">
                <Clock3 size={20} />
              </div>
            </div>
          </div>
        </section>

        {/* =================================================
            TRIP INFORMATION
        ================================================= */}

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-gray-800">معلومات الرحلة</h2>

            <p className="mt-1 text-sm text-gray-400">
              المعلومات الأساسية ومواعيد الرحلة
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* START */}

            <div className="rounded-xl bg-gray-50 p-4">
              <p className="text-xs text-gray-400">تاريخ ووقت المغادرة</p>

              <p className="mt-2 font-semibold text-gray-700">
                {formatDateTime(trip?.startDate)}
              </p>
            </div>

            {/* END */}

            <div className="rounded-xl bg-gray-50 p-4">
              <p className="text-xs text-gray-400">تاريخ ووقت العودة</p>

              <p className="mt-2 font-semibold text-gray-700">
                {formatDateTime(trip?.endDate)}
              </p>
            </div>

            {/* AIRLINE */}

            <div className="rounded-xl bg-gray-50 p-4">
              <p className="text-xs text-gray-400">شركة الطيران</p>

              <p className="mt-2 font-semibold text-gray-700">
                {trip?.airline || "—"}
              </p>
            </div>

            {/* SEATS */}

            <div className="rounded-xl bg-gray-50 p-4">
              <p className="text-xs text-gray-400">المقاعد المحجوزة</p>

              <p className="mt-2 font-semibold text-gray-700">{bookedSeats}</p>
            </div>
          </div>
        </section>

        {/* =================================================
            FLIGHT ROUTE
        ================================================= */}

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-2">
            <Plane size={20} className="text-gray-500" />

            <div>
              <h2 className="text-lg font-bold text-gray-800">مسار الرحلة</h2>

              <p className="text-sm text-gray-400">مطار المغادرة والوصول</p>
            </div>
          </div>

          <div className="grid items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
            {/* DEPARTURE */}

            <div className="rounded-2xl bg-gray-50 p-5">
              <p className="text-xs text-gray-400">مطار المغادرة</p>

              <p dir="ltr" className="mt-2 text-2xl font-bold text-gray-800">
                {trip?.departureAirport || "—"}
              </p>
            </div>

            {/* ARROW */}

            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#D4A017]/10 text-[#D4A017]">
              <ArrowLeft size={22} />
            </div>

            {/* ARRIVAL */}

            <div className="rounded-2xl bg-gray-50 p-5">
              <p className="text-xs text-gray-400">مطار الوصول</p>

              <p dir="ltr" className="mt-2 text-2xl font-bold text-gray-800">
                {trip?.arrivalAirport || "—"}
              </p>
            </div>
          </div>
        </section>

        {/* =================================================
            PROGRAMS
        ================================================= */}

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-gray-800">
                البرامج المرتبطة
              </h2>

              <p className="mt-1 text-sm text-gray-400">
                البرامج الموجودة ضمن هذه الرحلة
              </p>
            </div>

            <span className="rounded-xl bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-600">
              {programCount} {getProgramLabel(programCount)}
            </span>
          </div>

          {/* =================================================
              NO PROGRAMS
          ================================================= */}

          {programCount === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 p-8 text-center">
              <FileText size={28} className="mx-auto text-gray-300" />

              <p className="mt-3 text-sm text-gray-400">
                لا توجد برامج مرتبطة بهذه الرحلة
              </p>
            </div>
          ) : (
            /* =================================================
               PROGRAM LIST
            ================================================= */

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {programs.map((program, index) => {
                const imageUrl = getImageUrl(program?.image);

                const typeClass =
                  programTypeStyles[program?.type] ||
                  "bg-gray-100 text-gray-600";

                return (
                  <div
                    key={program?.tripProgramId || program?._id || index}
                    className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md"
                  >
                    {/* =================================================
                        PROGRAM IMAGE
                    ================================================= */}

                    <div
                      className={`group relative overflow-hidden bg-gray-100 ${
                        imageUrl ? "cursor-pointer" : ""
                      }`}
                      onClick={() => {
                        if (imageUrl) {
                          setPreviewImage({
                            url: imageUrl,
                            name: program?.name || "برنامج",
                          });
                        }
                      }}
                    >
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={program?.name || "برنامج"}
                          className="h-52 w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                          onError={(e) => {
                            console.error("PROGRAM IMAGE ERROR:", imageUrl);

                            e.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="flex h-52 items-center justify-center bg-gradient-to-br from-gray-100 to-gray-50">
                          <div className="text-center">
                            <ImageIcon
                              size={34}
                              className="mx-auto text-gray-300"
                            />

                            <p className="mt-2 text-xs text-gray-400">
                              لا توجد صورة
                            </p>
                          </div>
                        </div>
                      )}

                      {/* IMAGE HOVER */}

                      {imageUrl && (
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/25">
                          <span className="translate-y-2 rounded-xl bg-white/95 px-4 py-2 text-xs font-semibold text-gray-800 opacity-0 shadow-md transition group-hover:translate-y-0 group-hover:opacity-100">
                            عرض الصورة
                          </span>
                        </div>
                      )}

                      {/* NUMBER */}

                      <div className="absolute right-3 top-3 flex h-10 min-w-10 items-center justify-center rounded-xl bg-gray-900 px-3 text-xs font-bold text-white shadow-lg">
                        #{program?.number || index + 1}
                      </div>
                    </div>

                    {/* =================================================
                        PROGRAM INFO
                    ================================================= */}

                    <div className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-bold text-gray-800">
                            {program?.name || "برنامج بدون اسم"}
                          </h3>

                          {program?.type && (
                            <span
                              className={`mt-2 inline-flex rounded-lg px-2.5 py-1 text-[10px] font-semibold ${typeClass}`}
                            >
                              {program.type}
                            </span>
                          )}
                        </div>

                        <div className="shrink-0 rounded-xl bg-gray-50 px-3 py-2 text-center">
                          <p className="text-[9px] text-gray-400">البرنامج</p>

                          <p className="text-base font-bold text-gray-800">
                            #{program?.number || index + 1}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* =================================================
            NOTES
        ================================================= */}

        {trip?.notes && (
          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <FileText size={19} className="text-gray-500" />

              <h2 className="text-lg font-bold text-gray-800">ملاحظات</h2>
            </div>

            <div className="rounded-xl bg-[#D4A017]/5 p-4">
              <p className="text-sm leading-7 text-gray-700">{trip.notes}</p>
            </div>
          </section>
        )}

        {/* =================================================
            BOTTOM ACTIONS
        ================================================= */}

        <div className="flex flex-col gap-3 border-t border-gray-200 pt-5 sm:flex-row">
          <button
            type="button"
            onClick={handleBack}
            className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            العودة إلى الرحلات
          </button>

          <button
            type="button"
            onClick={handleEdit}
            className="flex-1 rounded-xl bg-[#D4A017] px-4 py-3 text-sm font-medium text-white transition hover:opacity-90"
          >
            تعديل الرحلة
          </button>
        </div>
      </div>

      {/* =====================================================
          PROGRAM IMAGE POPUP
      ===================================================== */}

      {previewImage && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => {
            setPreviewImage(null);
          }}
        >
          {/* =================================================
              POPUP CONTAINER
          ================================================= */}

          <div
            className="relative flex max-h-[92vh] max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            {/* CLOSE */}

            <button
              type="button"
              onClick={() => {
                setPreviewImage(null);
              }}
              className="absolute left-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
            >
              <X size={20} />
            </button>

            {/* IMAGE */}

            <div className="flex max-h-[80vh] items-center justify-center bg-black">
              <img
                src={previewImage.url}
                alt={previewImage.name}
                className="max-h-[80vh] max-w-full object-contain"
              />
            </div>

            {/* IMAGE NAME */}

            <div className="bg-white px-5 py-4 text-center">
              <p className="font-semibold text-gray-800">{previewImage.name}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
