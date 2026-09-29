import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import {
  CalendarDays,
  Plane,
  Users,
  Clock3,
  Activity,
  UserPlus,
  UserPen,
  UserMinus,
  FilePlus2,
  FilePen,
  FileX2,
  Ticket,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  MapPin,
  IdCard,
} from "lucide-react";

import api from "../api";

// ============================================================
// HELPERS
// ============================================================

const formatDate = (date) => {
  if (!date) return "—";

  return new Intl.DateTimeFormat("ar-MA", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
};

const formatTime = (date) => {
  if (!date) return "";

  return new Intl.DateTimeFormat("ar-MA", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
};

// ============================================================
// DOCUMENT HELPERS
// ============================================================

const hasDocumentFile = (document) => {
  if (!document) {
    return false;
  }

  return Boolean(
    document.image ||
      document.file ||
      document.fileUrl ||
      document.url ||
      document.path,
  );
};

const getMissingDocumentStatistics = (customers) => {
  let missingPassports = 0;
  let missingVisas = 0;
  let missingTickets = 0;

  for (const customer of customers || []) {
    // --------------------------------------------------------
    // PASSPORT
    // --------------------------------------------------------

    const passport = customer?.passportId;

    if (!passport || !hasDocumentFile(passport)) {
      missingPassports++;
    }

    // --------------------------------------------------------
    // VISA
    // --------------------------------------------------------

    const visaRequired = customer?.visaRequired !== false;
    const visa = customer?.visaId;

    if (visaRequired && (!visa || !hasDocumentFile(visa))) {
      missingVisas++;
    }

    // --------------------------------------------------------
    // TICKET
    // --------------------------------------------------------

    const ticketRequired = customer?.ticketRequired !== false;
    const ticket = customer?.ticketId;

    if (ticketRequired && (!ticket || !hasDocumentFile(ticket))) {
      missingTickets++;
    }
  }

  return {
    missingPassports,
    missingVisas,
    missingTickets,
  };
};

// ============================================================
// GET CUSTOMERS FROM HOTELS / ROOMS
// ============================================================

const flattenCustomers = (data) => {
  if (!Array.isArray(data)) {
    return [];
  }

  // ----------------------------------------------------------
  // If backend already returns customers directly
  // ----------------------------------------------------------

  if (
    data.length === 0 ||
    data.some(
      (item) =>
        item &&
        (item.firstName ||
          item.lastName ||
          item.fullName ||
          item.passportId ||
          item.visaId ||
          item.ticketId),
    )
  ) {
    return data;
  }

  // ----------------------------------------------------------
  // Hotels -> Rooms -> Customers
  // ----------------------------------------------------------

  const customers = [];

  for (const hotel of data) {
    for (const room of hotel?.rooms || []) {
      for (const customer of room?.customers || []) {
        customers.push(customer);
      }
    }
  }

  return customers;
};

// ============================================================
// ACTIVITY ICON
// ============================================================

const getActivityIcon = (activity) => {
  const entity = String(activity?.entity || "").toLowerCase();
  const action = String(activity?.action || "").toUpperCase();

  if (entity === "customer") {
    if (action === "CREATE") return UserPlus;
    if (action === "UPDATE") return UserPen;
    if (action === "MOVE") return ChevronLeft;
    if (action === "DELETE") return UserMinus;
  }

  if (entity === "passport") {
    if (action === "UPLOAD") return FilePlus2;
    if (action === "CREATE") return FilePlus2;
    if (action === "UPDATE") return FilePen;
    if (action === "DELETE") return FileX2;
  }

  if (entity === "visa") {
    if (action === "UPLOAD") return ShieldCheck;
    if (action === "CREATE") return ShieldCheck;
    if (action === "UPDATE") return ShieldCheck;
    if (action === "DELETE") return FileX2;
  }

  if (entity === "ticket") {
    if (action === "UPLOAD") return Ticket;
    if (action === "CREATE") return Ticket;
    if (action === "UPDATE") return Ticket;
    if (action === "DELETE") return FileX2;
  }

  return Activity;
};

// ============================================================
// ACTIVITY LABEL
// ============================================================

const getActivityLabel = (activity) => {
  const entity = String(activity?.entity || "").toLowerCase();
  const action = String(activity?.action || "").toUpperCase();

  const entityLabels = {
    customer: "عميل",
    passport: "جواز سفر",
    visa: "تأشيرة",
    ticket: "تذكرة",
  };

  const actionLabels = {
    CREATE: "إضافة",
    UPDATE: "تعديل",
    MOVE: "نقل",
    DELETE: "حذف",
    UPLOAD: "رفع",
  };

  return `${actionLabels[action] || ""} ${
    entityLabels[entity] || activity?.entity || ""
  }`.trim();
};

// ============================================================
// TRIP STATISTICS
// ============================================================

function TripStatistics({ trip }) {
  const tripId = trip?._id;

  // ----------------------------------------------------------
  // CUSTOMERS
  // ----------------------------------------------------------

  const customersQuery = useQuery({
    queryKey: ["dashboard-trip-customers", tripId],

    queryFn: async () => {
      if (!tripId) {
        return [];
      }

      const response = await api.get(`/customers/trip/${tripId}`);

      return Array.isArray(response.data) ? response.data : [];
    },

    enabled: !!tripId,

    staleTime: 30 * 1000,
  });

  // ----------------------------------------------------------
  // CUSTOMERS
  // ----------------------------------------------------------

  const customers = useMemo(() => {
    return flattenCustomers(customersQuery.data);
  }, [customersQuery.data]);

  // ----------------------------------------------------------
  // DOCUMENT STATISTICS
  // ----------------------------------------------------------

  const statistics = useMemo(() => {
    return getMissingDocumentStatistics(customers);
  }, [customers]);

  // ----------------------------------------------------------
  // CUSTOMER COUNT
  // ----------------------------------------------------------

  const customerCount = customers.length;

  // ----------------------------------------------------------
  // OPTIONAL TRIP CAPACITY
  //
  // This does NOT come from allocations.
  // It only uses a field already present on the trip object.
  //
  // If your Trip model has no capacity field, only the
  // customer count will be displayed.
  // ----------------------------------------------------------

  const totalSeats =
    trip?.totalSeats ??
    trip?.seats ??
    trip?.capacity ??
    null;

  const isLoading = customersQuery.isLoading;

  // ----------------------------------------------------------
  // RENDER
  // ----------------------------------------------------------

  return (
    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {/* ================================================== */}
      {/* CUSTOMERS */}
      {/* ================================================== */}

      <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <Users className="h-3.5 w-3.5 text-slate-500" />

          <span className="text-[10px] font-medium text-slate-400">
            المعتمرون
          </span>
        </div>

        {isLoading ? (
          <div className="mt-1.5 h-5 w-12 animate-pulse rounded bg-slate-200" />
        ) : (
          <div className="mt-1 text-sm font-bold text-slate-800">
            {customerCount}
            {totalSeats !== null && `/${totalSeats}`}
          </div>
        )}
      </div>

      {/* ================================================== */}
      {/* PASSPORT */}
      {/* ================================================== */}

      <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <IdCard className="h-3.5 w-3.5 text-slate-500" />

          <span className="text-[10px] font-medium text-slate-400">
            جوازات ناقصة
          </span>
        </div>

        {isLoading ? (
          <div className="mt-1.5 h-5 w-6 animate-pulse rounded bg-slate-200" />
        ) : (
          <div
            className={`mt-1 text-sm font-bold ${
              statistics.missingPassports > 0
                ? "text-red-500"
                : "text-emerald-500"
            }`}
          >
            {statistics.missingPassports}
          </div>
        )}
      </div>

      {/* ================================================== */}
      {/* VISA */}
      {/* ================================================== */}

      <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-3.5 w-3.5 text-slate-500" />

          <span className="text-[10px] font-medium text-slate-400">
            تأشيرات ناقصة
          </span>
        </div>

        {isLoading ? (
          <div className="mt-1.5 h-5 w-6 animate-pulse rounded bg-slate-200" />
        ) : (
          <div
            className={`mt-1 text-sm font-bold ${
              statistics.missingVisas > 0
                ? "text-red-500"
                : "text-emerald-500"
            }`}
          >
            {statistics.missingVisas}
          </div>
        )}
      </div>

      {/* ================================================== */}
      {/* TICKET */}
      {/* ================================================== */}

      <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <Ticket className="h-3.5 w-3.5 text-slate-500" />

          <span className="text-[10px] font-medium text-slate-400">
            تذاكر ناقصة
          </span>
        </div>

        {isLoading ? (
          <div className="mt-1.5 h-5 w-6 animate-pulse rounded bg-slate-200" />
        ) : (
          <div
            className={`mt-1 text-sm font-bold ${
              statistics.missingTickets > 0
                ? "text-red-500"
                : "text-emerald-500"
            }`}
          >
            {statistics.missingTickets}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// MAIN COMPONENT
// ============================================================

function Dashboard() {
  const navigate = useNavigate();

  // ==========================================================
  // ACTIVITY PAGE
  // ==========================================================

  const [activityPage, setActivityPage] = useState(1);

  // ==========================================================
  // DASHBOARD QUERY
  // ==========================================================

  const {
    data: dashboardData,
    isLoading,
    isError,
    isFetching,
  } = useQuery({
    queryKey: ["dashboard", activityPage],

    queryFn: async () => {
      const response = await api.get(`/dashboard?page=${activityPage}`);

      return response.data;
    },

    staleTime: 30 * 1000,

    refetchInterval: 60 * 1000,

    placeholderData: (previousData) => previousData,
  });

  const todayTrips = dashboardData?.todayTrips || [];

  const upcomingTrips = dashboardData?.upcomingTrips || [];

  const activities = dashboardData?.activities || [];

  const activityPagination = dashboardData?.activityPagination || {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  };

  // ==========================================================
  // TODAY
  // ==========================================================

  const today = useMemo(() => {
    return new Intl.DateTimeFormat("ar-MA", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());
  }, []);

  // ==========================================================
  // LOADING
  // ==========================================================

  if (isLoading) {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-50 p-4 md:p-6">
        <div className="mx-auto max-w-[1600px]">
          <div className="mb-6">
            <div className="h-8 w-40 animate-pulse rounded-lg bg-slate-200" />

            <div className="mt-2 h-4 w-64 animate-pulse rounded bg-slate-200" />
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <div className="h-[420px] animate-pulse rounded-2xl bg-white shadow-sm" />

            <div className="h-[420px] animate-pulse rounded-2xl bg-white shadow-sm" />
          </div>

          <div className="mt-5 h-[420px] animate-pulse rounded-2xl bg-white shadow-sm" />
        </div>
      </div>
    );
  }

  // ==========================================================
  // ERROR
  // ==========================================================

  if (isError) {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-50 p-4 md:p-6">
        <div className="mx-auto max-w-[1600px]">
          <div className="rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
              <Activity className="h-6 w-6 text-red-500" />
            </div>

            <h2 className="mt-4 text-lg font-bold text-slate-900">
              تعذر تحميل لوحة التحكم
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              حدث خطأ أثناء جلب بيانات لوحة التحكم.
            </p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              إعادة المحاولة
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-[1600px] p-4 md:p-6 lg:p-8">
        {/* ================================================== */}
        {/* HEADER */}
        {/* ================================================== */}

        <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500 shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

              لوحة التشغيل
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">
              لوحة التحكم
            </h1>

            <p className="mt-1.5 text-sm text-slate-500">
              نظرة سريعة على رحلات اليوم وآخر العمليات
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
            <CalendarDays className="h-4 w-4 text-slate-400" />

            <span className="text-sm font-medium text-slate-600">
              {today}
            </span>
          </div>
        </div>

        {/* ================================================== */}
        {/* MAIN GRID */}
        {/* ================================================== */}

        <div className="grid gap-5 xl:grid-cols-2">
          {/* ================================================= */}
          {/* TODAY'S TRIPS */}
          {/* ================================================= */}

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100">
                  <Plane className="h-5 w-5 text-slate-700" />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    رحلات اليوم
                  </h2>

                  <p className="mt-0.5 text-xs text-slate-400">
                    الرحلات التي تبدأ اليوم
                  </p>
                </div>
              </div>

              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
                {todayTrips.length}
              </span>
            </div>

            {todayTrips.length === 0 ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center px-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-50">
                  <Plane className="h-6 w-6 text-slate-300" />
                </div>

                <h3 className="mt-4 text-sm font-bold text-slate-700">
                  لا توجد رحلات اليوم
                </h3>

                <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">
                  لا توجد رحلة مجدولة للبدء اليوم.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {todayTrips.map((trip) => {
                  return (
                    <div
                      key={trip._id}
                      className="group px-5 py-4 transition hover:bg-slate-50"
                    >
                      <div className="flex items-start gap-4">
                        <div className="flex min-w-[65px] flex-col items-center">
                          <span className="text-lg font-bold text-slate-900">
                            {formatTime(trip.startDate)}
                          </span>

                          <span className="mt-1 text-[11px] text-slate-400">
                            اليوم
                          </span>
                        </div>

                        <div className="mt-1 h-12 w-px bg-slate-200" />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="truncate text-sm font-bold text-slate-900">
                                {trip.name || "رحلة بدون اسم"}
                              </h3>

                              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                                {trip.airline && (
                                  <span className="inline-flex items-center gap-1.5">
                                    <Plane className="h-3.5 w-3.5" />

                                    {trip.airline}
                                  </span>
                                )}

                                {trip.departureAirport && (
                                  <span className="inline-flex items-center gap-1.5">
                                    <MapPin className="h-3.5 w-3.5" />

                                    {trip.departureAirport}
                                  </span>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 opacity-0 transition group-hover:bg-white group-hover:text-slate-600 group-hover:opacity-100"
                              onClick={() => {
                                if (trip._id) {
                                  navigate(`/customers/${trip._id}`);
                                }
                              }}
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </button>
                          </div>

                          <TripStatistics trip={trip} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* ================================================= */}
          {/* UPCOMING TRIPS */}
          {/* ================================================= */}

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100">
                  <Clock3 className="h-5 w-5 text-slate-700" />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    الرحلات القادمة
                  </h2>

                  <p className="mt-0.5 text-xs text-slate-400">
                    أقرب الرحلات المجدولة
                  </p>
                </div>
              </div>

              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
                {upcomingTrips.length}
              </span>
            </div>

            {upcomingTrips.length === 0 ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center px-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-50">
                  <CalendarDays className="h-6 w-6 text-slate-300" />
                </div>

                <h3 className="mt-4 text-sm font-bold text-slate-700">
                  لا توجد رحلات قادمة
                </h3>

                <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">
                  لا توجد رحلات مجدولة بعد رحلات اليوم.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {upcomingTrips.map((trip) => {
                  return (
                    <div
                      key={trip._id}
                      className="group flex items-start gap-4 px-5 py-4 transition hover:bg-slate-50"
                    >
                      <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-slate-50">
                        <span className="text-sm font-bold text-slate-900">
                          {new Date(trip.startDate).getDate()}
                        </span>

                        <span className="text-[10px] text-slate-400">
                          {new Intl.DateTimeFormat("ar-MA", {
                            month: "short",
                          }).format(new Date(trip.startDate))}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-bold text-slate-800">
                              {trip.name || "رحلة بدون اسم"}
                            </h3>

                            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-400">
                              <span>
                                {formatDate(trip.startDate)}
                              </span>

                              {trip.airline && (
                                <span className="inline-flex items-center gap-1">
                                  <Plane className="h-3 w-3" />

                                  {trip.airline}
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              if (trip._id) {
                                navigate(`/customers/${trip._id}`);
                              }
                            }}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white hover:text-slate-700"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                        </div>

                        <TripStatistics trip={trip} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* ================================================== */}
        {/* RECENT ACTIVITY */}
        {/* ================================================== */}

        <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* HEADER */}

          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100">
                <Activity className="h-5 w-5 text-slate-700" />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  آخر العمليات
                </h2>

                <p className="mt-0.5 text-xs text-slate-400">
                  آخر التعديلات والإجراءات في النظام
                </p>
              </div>
            </div>

            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
              {activityPagination.total}
            </span>
          </div>

          {/* LOADING NEXT PAGE */}

          {isFetching && (
            <div className="h-0.5 w-full overflow-hidden bg-slate-100">
              <div className="h-full w-1/3 animate-pulse bg-slate-400" />
            </div>
          )}

          {/* ACTIVITIES */}

          {activities.length === 0 ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center px-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-50">
                <Activity className="h-6 w-6 text-slate-300" />
              </div>

              <h3 className="mt-4 text-sm font-bold text-slate-700">
                لا توجد عمليات حديثة
              </h3>

              <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">
                ستظهر هنا آخر العمليات التي تتم على المعتمرين والوثائق.
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-100">
                {activities.map((activity, index) => {
                  const Icon = getActivityIcon(activity);

                  const label = getActivityLabel(activity);

                  return (
                    <div
                      key={activity._id || index}
                      className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50">
                        <Icon className="h-4.5 w-4.5 text-slate-600" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                            {label}
                          </span>

                          {activity.userId?.name && (
                            <span className="text-[11px] text-slate-400">
                              بواسطة {activity.userId.name}
                            </span>
                          )}
                        </div>

                        <p className="mt-1.5 text-sm font-medium leading-6 text-slate-700">
                          {activity.description ||
                            "تم تنفيذ عملية على النظام"}
                        </p>
                      </div>

                      <div className="hidden shrink-0 text-left sm:block">
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          <Clock3 className="h-3.5 w-3.5" />

                          {formatTime(activity.createdAt)}
                        </div>

                        <div className="mt-1 text-[10px] text-slate-300">
                          {formatDate(activity.createdAt)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* ================================================== */}
              {/* PAGINATION */}
              {/* ================================================== */}

              {activityPagination.totalPages > 1 && (
                <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
                  {/* RESULT INFO */}

                  <div className="text-xs text-slate-400">
                    الصفحة{" "}
                    <span className="font-bold text-slate-600">
                      {activityPagination.page}
                    </span>{" "}
                    من{" "}
                    <span className="font-bold text-slate-600">
                      {activityPagination.totalPages}
                    </span>
                  </div>

                  {/* BUTTONS */}

                  <div className="flex items-center gap-1.5">
                    {/* PREVIOUS */}

                    <button
                      type="button"
                      disabled={
                        !activityPagination.hasPreviousPage ||
                        isFetching
                      }
                      onClick={() => {
                        if (activityPagination.hasPreviousPage) {
                          setActivityPage(
                            (current) => current - 1,
                          );
                        }
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>

                    {/* PAGE NUMBERS */}

                    {Array.from(
                      {
                        length: activityPagination.totalPages,
                      },
                      (_, index) => index + 1,
                    ).map((page) => (
                      <button
                        key={page}
                        type="button"
                        disabled={isFetching}
                        onClick={() => setActivityPage(page)}
                        className={`flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-xs font-bold transition ${
                          page === activityPagination.page
                            ? "bg-slate-900 text-white"
                            : "border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                        } disabled:cursor-not-allowed disabled:opacity-60`}
                      >
                        {page}
                      </button>
                    ))}

                    {/* NEXT */}

                    <button
                      type="button"
                      disabled={
                        !activityPagination.hasNextPage ||
                        isFetching
                      }
                      onClick={() => {
                        if (activityPagination.hasNextPage) {
                          setActivityPage(
                            (current) => current + 1,
                          );
                        }
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* ================================================== */}
        {/* FOOTER */}
        {/* ================================================== */}

        <div className="mt-5 flex items-center justify-center gap-2 text-[11px] text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

          يتم تحديث البيانات تلقائياً
        </div>
      </div>
    </div>
  );
}

export default Dashboard;