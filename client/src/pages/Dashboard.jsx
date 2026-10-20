
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import { formatDate } from "../utils/date";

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
  LayoutDashboard,
  RefreshCw,
  AlertCircle,
  Loader2,
} from "lucide-react";

import api from "../api";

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
    const passport = customer?.passportId;

    if (!passport || !hasDocumentFile(passport)) {
      missingPassports++;
    }

    const visaRequired = customer?.visaRequired !== false;
    const visa = customer?.visaId;

    if (visaRequired && (!visa || !hasDocumentFile(visa))) {
      missingVisas++;
    }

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

  return `${actionLabels[action] || ""} ${entityLabels[entity] || activity?.entity || ""
    }`.trim();
};

// ============================================================
// REUSABLE SECTION HEADING
// ============================================================

function SectionHeading({
  icon: Icon,
  title,
  description,
  count,
  accent = "blue",
}) {
  const colors = {
    blue: {
      icon: "bg-[#2E72A8]/10 text-[#2E72A8]",
      count: "bg-[#2E72A8]/10 text-[#2E72A8]",
    },
    orange: {
      icon: "bg-[#D17146]/10 text-[#D17146]",
      count: "bg-[#D17146]/10 text-[#B75B35]",
    },
  };

  const color = colors[accent] || colors.blue;

  return (
    <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-5 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] ${color.icon}`}
        >
          <Icon size={21} strokeWidth={1.9} />
        </div>

        <div className="min-w-0">
          <h2 className="text-sm font-extrabold text-gray-900 sm:text-base">
            {title}
          </h2>

          {description && (
            <p className="mt-1 text-[11px] leading-5 text-gray-400 sm:text-xs">
              {description}
            </p>
          )}
        </div>
      </div>

      {count !== undefined && (
        <span
          className={`flex h-8 min-w-8 shrink-0 items-center justify-center rounded-xl px-2.5 text-xs font-extrabold tabular-nums ${color.count}`}
        >
          {count}
        </span>
      )}
    </div>
  );
}

// ============================================================
// EMPTY STATE
// ============================================================

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center px-5 py-10 text-center sm:min-h-[300px]">
      <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-[#2E72A8]/[0.06] text-[#2E72A8]/50">
        <Icon size={28} strokeWidth={1.7} />
      </div>

      <h3 className="mt-5 text-sm font-extrabold text-gray-800">
        {title}
      </h3>

      <p className="mt-2 max-w-xs text-xs leading-6 text-gray-400">
        {description}
      </p>
    </div>
  );
}

// ============================================================
// TRIP STATISTICS
// ============================================================

function TripStatistics({ trip }) {
  const tripId = trip?._id;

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

  const customers = useMemo(() => {
    return flattenCustomers(customersQuery.data);
  }, [customersQuery.data]);

  const statistics = useMemo(() => {
    return getMissingDocumentStatistics(customers);
  }, [customers]);

  const customerCount = customers.length;

  const totalSeats =
    trip?.totalSeats ??
    trip?.seats ??
    trip?.capacity ??
    null;

  const isLoading = customersQuery.isLoading;

  const statItems = [
    {
      label: "المعتمرون",
      icon: Users,
      value: customerCount,
      color: "text-[#2E72A8]",
      background: "bg-[#2E72A8]/[0.07]",
      alert: false,
    },
    {
      label: "جوازات ناقصة",
      icon: IdCard,
      value: statistics.missingPassports,
      alert: statistics.missingPassports > 0,
    },
    {
      label: "تأشيرات ناقصة",
      icon: ShieldCheck,
      value: statistics.missingVisas,
      alert: statistics.missingVisas > 0,
    },
    {
      label: "تذاكر ناقصة",
      icon: Ticket,
      value: statistics.missingTickets,
      alert: statistics.missingTickets > 0,
    },
  ];

  return (
    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {statItems.map((item, index) => {
        const Icon = item.icon;

        const iconColor =
          item.color ||
          (item.alert ? "text-[#D17146]" : "text-emerald-600");

        const iconBackground =
          item.background ||
          (item.alert ? "bg-[#D17146]/10" : "bg-emerald-50");

        return (
          <div
            key={item.label}
            className="rounded-xl border border-gray-100 bg-[#F8FAFC] p-2 transition-colors hover:border-gray-200 hover:bg-white"
          >
            <div className="flex min-w-0 items-center gap-1.5">
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${iconBackground} ${iconColor}`}
              >
                <Icon size={14} strokeWidth={2} />
              </div>

              <span className="text-[9px] font-semibold leading-4 text-gray-500 sm:text-[10px]">
                {item.label}
              </span>
            </div>

            {isLoading ? (
              <div className="mt-3 h-5 w-10 animate-pulse rounded-md bg-gray-200" />
            ) : (
              <div
                className={`mt-1.5 text-sm font-extrabold tabular-nums ${item.alert ? "text-[#D17146]" : "text-gray-800"
                  }`}
              >
                {item.value}
                {index === 0 && totalSeats !== null && (
                  <span className="mr-1 text-xs font-semibold text-gray-400">
                    /{totalSeats}
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ============================================================
// TRIP ROW
// ============================================================


function TripRow({ trip, upcoming = false, navigate }) {
  const tripDate = new Date(trip.startDate);

  const accent = upcoming
    ? {
      background: "bg-[#D17146]/[0.06]",
      border: "border-[#D17146]/10",
      date: "text-[#B75B35]",
      icon: "text-[#D17146]",
      hover: "hover:border-[#D17146]/20",
    }
    : {
      background: "bg-[#2E72A8]/[0.06]",
      border: "border-[#2E72A8]/10",
      date: "text-[#2E72A8]",
      icon: "text-[#2E72A8]",
      hover: "hover:border-[#2E72A8]/20",
    };

  return (
    <div className="group px-4 py-5 transition-colors hover:bg-[#F8FAFC] sm:px-6">
      <div className="flex items-start gap-3 sm:gap-4">
        {/* DATE — SAME DESIGN FOR BOTH SECTIONS */}
        <div
          className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-[15px] border ${accent.border} ${accent.background}`}
        >
          <span
            className={`text-base font-extrabold leading-5 ${accent.date}`}
          >
            {tripDate.getDate()}
          </span>

          <span className="mt-0.5 text-[10px] font-bold text-gray-400">
            {new Intl.DateTimeFormat("ar-MA", {
              month: "short",
            }).format(tripDate)}
          </span>
        </div>

        <div className="mt-1 hidden h-12 w-px shrink-0 bg-gray-100 sm:block" />

        {/* TRIP DETAILS */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h3
                dir="ltr"
                className="truncate text-left text-sm font-extrabold text-gray-900 transition-colors group-hover:text-[#2E72A8]"
              >
                {trip.name || "رحلة بدون اسم"}
              </h3>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] text-gray-400">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays size={13} className={accent.icon} />
                  {formatDate(trip.startDate)}
                </span>

                {trip.airline && (
                  <span className="inline-flex items-center gap-1.5">
                    <Plane size={13} className="text-[#2E72A8]" />
                    {trip.airline}
                  </span>
                )}

                {trip.departureAirport && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={13} className="text-[#D17146]" />
                    {trip.departureAirport}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              aria-label={`عرض رحلة ${trip.name || ""}`}
              onClick={() => {
                if (trip._id) {
                  navigate(`/customers/${trip._id}`);
                }
              }}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-transparent text-gray-300 transition ${accent.hover} hover:bg-[#2E72A8]/[0.06] hover:text-[#2E72A8] focus:outline-none focus:ring-2 focus:ring-[#2E72A8]/20`}
            >
              <ChevronLeft size={18} />
            </button>
          </div>

          {/* SAME STATISTICS DESIGN */}
          <TripStatistics trip={trip} />
        </div>
      </div>
    </div>
  );
}


// ============================================================
// ACTIVITY ITEM
// ============================================================

function ActivityItem({ activity, index }) {
  const Icon = getActivityIcon(activity);
  const label = getActivityLabel(activity);

  const action = String(activity?.action || "").toUpperCase();

  const isDelete = action === "DELETE";
  const isCreate = action === "CREATE" || action === "UPLOAD";
  const isUpdate = action === "UPDATE" || action === "MOVE";

  const iconColor = isDelete
    ? "text-red-500"
    : isCreate
      ? "text-emerald-600"
      : isUpdate
        ? "text-[#D17146]"
        : "text-[#2E72A8]";

  const iconBackground = isDelete
    ? "bg-red-50"
    : isCreate
      ? "bg-emerald-50"
      : isUpdate
        ? "bg-[#D17146]/10"
        : "bg-[#2E72A8]/[0.07]";

  return (
    <div className="flex items-start gap-3 px-4 py-4 transition-colors hover:bg-[#F8FAFC] sm:gap-4 sm:px-6">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] ${iconBackground} ${iconColor}`}
      >
        <Icon size={18} strokeWidth={1.9} />
      </div>

      <div className="min-w-0 flex-1 pt-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${isDelete
              ? "bg-red-50 text-red-600"
              : isCreate
                ? "bg-emerald-50 text-emerald-700"
                : isUpdate
                  ? "bg-[#D17146]/10 text-[#B75B35]"
                  : "bg-[#2E72A8]/[0.07] text-[#2E72A8]"
              }`}
          >
            {label}
          </span>

          {activity.userId?.name && (
            <span className="text-[10px] text-gray-400">
              بواسطة {activity.userId.name}
            </span>
          )}
        </div>

        <p className="mt-2 break-words text-xs font-medium leading-6 text-gray-700 sm:text-sm">
          {activity.description || "تم تنفيذ عملية على النظام"}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-gray-400 sm:hidden">
          <span className="inline-flex items-center gap-1">
            <Clock3 size={12} />
            {formatDate(activity.createdAt)}
          </span>

          <span>{formatDate(activity.createdAt)}</span>
        </div>
      </div>

      <div className="hidden shrink-0 flex-col items-end pt-1 sm:flex">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-500">
          <Clock3 size={13} className="text-[#2E72A8]/60" />
          {formatDate(activity.createdAt)}
        </div>

        <div className="mt-1.5 text-[10px] text-gray-400">
          {formatDate(activity.createdAt)}
        </div>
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
      <div
        dir="rtl"
        className="min-h-full bg-[#F5F7FA] px-4 py-5 sm:px-6 sm:py-7 lg:px-8"
      >
        <div className="mx-auto max-w-[1600px] space-y-7">
          <div className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-l from-[#245D87] via-[#2E72A8] to-[#4389B8] px-5 py-8 shadow-lg shadow-[#2E72A8]/10 sm:px-8">
            <div className="pointer-events-none absolute -left-12 -top-20 h-64 w-64 rounded-full border border-white/10" />

            <div className="relative flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[20px] border border-white/15 bg-white/10 sm:h-16 sm:w-16">
                <Loader2 size={27} className="animate-spin" />
              </div>

              <div>
                <div className="mb-2 h-3 w-28 animate-pulse rounded bg-white/20" />

                <div className="h-8 w-48 animate-pulse rounded-lg bg-white/20" />

                <div className="mt-3 h-3 w-64 max-w-full animate-pulse rounded bg-white/15" />
              </div>
            </div>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            {[1, 2].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-[26px] border border-gray-200/80 bg-white shadow-sm"
              >
                <div className="flex items-center gap-3 border-b border-gray-100 p-5">
                  <div className="h-11 w-11 animate-pulse rounded-[15px] bg-gray-100" />

                  <div className="space-y-2">
                    <div className="h-4 w-28 animate-pulse rounded bg-gray-100" />

                    <div className="h-3 w-40 animate-pulse rounded bg-gray-100" />
                  </div>
                </div>

                <div className="space-y-4 p-5">
                  {[1, 2, 3].map((row) => (
                    <div
                      key={row}
                      className="h-28 animate-pulse rounded-[18px] bg-[#F8FAFC]"
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-[26px] border border-gray-200/80 bg-white shadow-sm">
            <div className="border-b border-gray-100 p-5">
              <div className="h-5 w-36 animate-pulse rounded bg-gray-100" />
            </div>

            <div className="space-y-4 p-5">
              {[1, 2, 3, 4].map((row) => (
                <div
                  key={row}
                  className="h-16 animate-pulse rounded-[16px] bg-[#F8FAFC]"
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 py-2 text-xs text-gray-400">
            <Loader2 size={15} className="animate-spin text-[#D17146]" />
            جاري تحميل بيانات لوحة التحكم...
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================
  // ERROR
  // ==========================================================

  if (isError) {
    return (
      <div
        dir="rtl"
        className="min-h-full bg-[#F5F7FA] px-4 py-5 sm:px-6 sm:py-7 lg:px-8"
      >
        <div className="mx-auto max-w-[1600px] space-y-7">
          <header className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-l from-[#245D87] via-[#2E72A8] to-[#4389B8] px-5 py-7 text-white shadow-lg shadow-[#2E72A8]/10 sm:px-8 sm:py-9">
            <div className="pointer-events-none absolute -left-12 -top-20 h-64 w-64 rounded-full border border-white/10" />

            <div className="relative flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[20px] border border-white/15 bg-white/10 sm:h-16 sm:w-16">
                <LayoutDashboard size={28} strokeWidth={1.8} />
              </div>

              <div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F6C9A4]" />

                  <span className="text-[10px] font-bold tracking-[0.18em] text-white/70">
                    إدارة ومتابعة النظام
                  </span>
                </div>

                <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  لوحة التحكم
                </h1>

                <p className="mt-2 text-xs leading-6 text-white/75 sm:text-sm">
                  نظرة سريعة على رحلات اليوم وآخر العمليات.
                </p>
              </div>
            </div>
          </header>

          <div className="rounded-[26px] border border-red-100 bg-white px-5 py-12 text-center shadow-sm sm:px-8">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-red-50 text-red-500">
              <AlertCircle size={28} />
            </div>

            <h2 className="mt-5 text-lg font-extrabold text-gray-900">
              تعذر تحميل لوحة التحكم
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              حدث خطأ أثناء جلب بيانات لوحة التحكم.
            </p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#D17146] px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#BA6038] active:scale-[0.98]"
            >
              <RefreshCw size={15} />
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
    <div
      dir="rtl"
      className="min-h-full bg-[#F5F7FA] px-4 py-5 sm:px-6 sm:py-7 lg:px-8"
    >
      <div className="mx-auto max-w-[1600px] space-y-7">
        {/* ================================================== */}
        {/* HERO HEADER */}
        {/* ================================================== */}

        <header className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-l from-[#245D87] via-[#2E72A8] to-[#4389B8] px-5 py-7 text-white shadow-lg shadow-[#2E72A8]/10 sm:px-8 sm:py-9">
          <div className="pointer-events-none absolute -left-12 -top-20 h-64 w-64 rounded-full border border-white/10" />

          <div className="pointer-events-none absolute -left-1 top-12 h-40 w-40 rounded-full bg-white/[0.04]" />

          <div className="pointer-events-none absolute bottom-0 right-1/3 h-32 w-32 rounded-full bg-white/[0.04] blur-2xl" />

          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[20px] border border-white/15 bg-white/10 shadow-inner backdrop-blur-sm sm:h-16 sm:w-16">
                <LayoutDashboard size={29} strokeWidth={1.8} />
              </div>

              <div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F6C9A4]" />

                  <span className="text-[10px] font-bold tracking-[0.18em] text-white/70">
                    إدارة ومتابعة النظام
                  </span>
                </div>

                <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  لوحة التحكم
                </h1>

                <p className="mt-2 max-w-md text-xs leading-6 text-white/75 sm:text-sm">
                  نظرة شاملة على رحلات اليوم والرحلات القادمة وآخر العمليات في النظام.
                </p>
              </div>
            </div>

            <div className="inline-flex min-h-12 items-center gap-3 self-start rounded-2xl border border-white/15 bg-white/10 px-4 py-3 shadow-inner backdrop-blur-sm sm:self-center">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[#F6C9A4]">
                <CalendarDays size={18} />
              </div>

              <div>
                <p className="text-[10px] font-semibold text-white/60">
                  تاريخ اليوم
                </p>

                <p className="mt-1 text-xs font-bold text-white sm:text-sm">
                  {today}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* ================================================== */}
        {/* TRIPS GRID */}
        {/* ================================================== */}

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {/* ================================================= */}
          {/* TODAY'S TRIPS */}
          {/* ================================================= */}

          <section className="overflow-hidden rounded-[26px] border border-gray-200/80 bg-white shadow-sm">
            <SectionHeading
              icon={Plane}
              title="رحلات اليوم"
              description="الرحلات التي تبدأ اليوم"
              count={todayTrips.length}
            />

            {todayTrips.length === 0 ? (
              <EmptyState
                icon={Plane}
                title="لا توجد رحلات اليوم"
                description="لا توجد رحلة مجدولة للبدء اليوم."
              />
            ) : (
              <div className="divide-y divide-gray-100">
                {todayTrips.map((trip) => (
                  <TripRow
                    key={trip._id}
                    trip={trip}
                    navigate={navigate}
                  />
                ))}
              </div>
            )}
          </section>

          {/* ================================================= */}
          {/* UPCOMING TRIPS */}
          {/* ================================================= */}

          <section className="overflow-hidden rounded-[26px] border border-gray-200/80 bg-white shadow-sm">
            <SectionHeading
              icon={Clock3}
              title="الرحلات القادمة"
              description="أقرب الرحلات المجدولة"
              count={upcomingTrips.length}
              accent="orange"
            />

            {upcomingTrips.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="لا توجد رحلات قادمة"
                description="لا توجد رحلات مجدولة بعد رحلات اليوم."
              />
            ) : (
              <div className="divide-y divide-gray-100">
                {upcomingTrips.map((trip) => (
                  <TripRow
                    key={trip._id}
                    trip={trip}
                    upcoming
                    navigate={navigate}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        {/* ================================================== */}
        {/* RECENT ACTIVITY */}
        {/* ================================================== */}

        <section className="overflow-hidden rounded-[26px] border border-gray-200/80 bg-white shadow-sm">
          <SectionHeading
            icon={Activity}
            title="آخر العمليات"
            description="آخر التعديلات والإجراءات في النظام"
            count={activityPagination.total}
          />

          {/* LOADING INDICATOR */}

          {isFetching && (
            <div className="h-1 w-full overflow-hidden bg-gray-100">
              <div className="h-full w-1/3 animate-pulse rounded-full bg-[#D17146]" />
            </div>
          )}

          {/* ACTIVITIES */}

          {activities.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="لا توجد عمليات حديثة"
              description="ستظهر هنا آخر العمليات التي تتم على المعتمرين والوثائق."
            />
          ) : (
            <>
              <div className="divide-y divide-gray-100">
                {activities.map((activity, index) => (
                  <ActivityItem
                    key={activity._id || index}
                    activity={activity}
                    index={index}
                  />
                ))}
              </div>

              {/* ================================================== */}
              {/* PAGINATION */}
              {/* ================================================== */}

              {activityPagination.totalPages > 1 && (
                <div className="flex flex-col items-center justify-between gap-4 border-t border-gray-100 bg-[#F8FAFC]/70 px-5 py-5 sm:flex-row sm:px-6">
                  {/* RESULT INFO */}

                  <div className="text-xs text-gray-400">
                    الصفحة{" "}
                    <span className="font-extrabold text-gray-800">
                      {activityPagination.page}
                    </span>{" "}
                    من{" "}
                    <span className="font-extrabold text-gray-800">
                      {activityPagination.totalPages}
                    </span>
                  </div>

                  {/* PAGE BUTTONS */}

                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      aria-label="الصفحة السابقة"
                      disabled={
                        !activityPagination.hasPreviousPage ||
                        isFetching
                      }
                      onClick={() => {
                        if (activityPagination.hasPreviousPage) {
                          setActivityPage((current) => current - 1);
                        }
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:border-[#2E72A8]/30 hover:bg-[#2E72A8]/[0.06] hover:text-[#2E72A8] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronRight size={17} />
                    </button>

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
                        className={`flex h-9 min-w-9 items-center justify-center rounded-xl px-2.5 text-xs font-extrabold transition disabled:cursor-not-allowed disabled:opacity-60 ${page === activityPagination.page
                          ? "bg-[#2E72A8] text-white shadow-sm shadow-[#2E72A8]/20"
                          : "border border-gray-200 bg-white text-gray-500 hover:border-[#2E72A8]/30 hover:bg-[#2E72A8]/[0.06] hover:text-[#2E72A8]"
                          }`}
                      >
                        {page}
                      </button>
                    ))}

                    <button
                      type="button"
                      aria-label="الصفحة التالية"
                      disabled={
                        !activityPagination.hasNextPage ||
                        isFetching
                      }
                      onClick={() => {
                        if (activityPagination.hasNextPage) {
                          setActivityPage((current) => current + 1);
                        }
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:border-[#2E72A8]/30 hover:bg-[#2E72A8]/[0.06] hover:text-[#2E72A8] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft size={17} />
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

        <div className="flex flex-wrap items-center justify-center gap-2 py-1 text-[11px] text-gray-400">
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
            <RefreshCw size={11} />
          </span>

          يتم تحديث البيانات تلقائياً
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
