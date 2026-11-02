
import { useEffect, useMemo, useState } from "react";

import {
  Hotel,
  MapPin,
  Tag,
  FileText,
  X,
  Plus,
  Loader2,
  Search,
  Check,
  Building2,
  Sparkles,
  AlertCircle,
  Pencil,
} from "lucide-react";

import { swalError } from "../../utils/swal";
import api from "../../api";

export default function HotelModal({
  close,
  refresh,
  onSelect,
  selectedHotel = null,
  editingHotel = null,
  tripId,
}) {
  // =====================================================
  // MODE
  // =====================================================

  const isEditing = Boolean(editingHotel?._id);

  const [mode, setMode] = useState(
    isEditing ? "edit" : "existing"
  );

  // =====================================================
  // EXISTING HOTELS
  // =====================================================

  const [hotels, setHotels] = useState([]);
  const [loadingHotels, setLoadingHotels] = useState(false);
  const [search, setSearch] = useState("");

  const [selectedExistingHotel, setSelectedExistingHotel] =
    useState(selectedHotel);

  // =====================================================
  // CREATE / EDIT FORM
  // =====================================================

  const [form, setForm] = useState({
    name: editingHotel?.name || "",
    city: editingHotel?.city || "",
    type: editingHotel?.type || "اقتصادي",
    note: editingHotel?.note || "",
  });

  // =====================================================
  // SAVE LOADING
  // =====================================================

  const [loading, setLoading] = useState(false);

  // =====================================================
  // SYNC EDIT MODE AND FORM
  // =====================================================

  useEffect(() => {
    if (isEditing) {
      setMode("edit");

      setForm({
        name: editingHotel?.name || "",
        city: editingHotel?.city || "",
        type: editingHotel?.type || "اقتصادي",
        note: editingHotel?.note || "",
      });
    } else {
      setMode("existing");

      setForm({
        name: "",
        city: "",
        type: "اقتصادي",
        note: "",
      });
    }
  }, [editingHotel, isEditing]);

  useEffect(() => {
    setSelectedExistingHotel(selectedHotel);
  }, [selectedHotel]);

  // =====================================================
  // LOAD HOTELS ONLY IN ADD MODE
  // =====================================================

  useEffect(() => {
    if (isEditing || !tripId || mode !== "existing") {
      return;
    }

    loadHotels();
  }, [tripId, isEditing, mode]);

  // =====================================================
  // LOAD AVAILABLE HOTELS
  // =====================================================

  const loadHotels = async () => {
    if (!tripId || isEditing) {
      setHotels([]);
      setLoadingHotels(false);
      return;
    }

    try {
      setLoadingHotels(true);

      // GET ALL MASTER HOTELS

      const hotelsResponse = await api.get("/hotels");

      const allHotels = Array.isArray(hotelsResponse.data)
        ? hotelsResponse.data
        : Array.isArray(hotelsResponse.data?.hotels)
          ? hotelsResponse.data.hotels
          : [];

      // GET HOTELS ALREADY ATTACHED TO THIS TRIP

      const tripHotelsResponse = await api.get(
        `/hotels/trip/${tripId}`
      );

      const currentTripHotels = Array.isArray(
        tripHotelsResponse.data
      )
        ? tripHotelsResponse.data
        : [];

      // EXTRACT ATTACHED HOTEL IDS

      const usedHotelIds = new Set(
        currentTripHotels
          .map((item) => {
            return (
              item?.hotel?._id ||
              item?.hotelId?._id ||
              item?.hotelId
            );
          })
          .filter(Boolean)
          .map(String)
      );

      // ONLY SHOW HOTELS NOT ALREADY IN THIS TRIP

      const availableHotels = allHotels.filter(
        (hotel) => !usedHotelIds.has(String(hotel?._id))
      );

      setHotels(availableHotels);
    } catch (error) {
      setHotels([]);
    } finally {
      setLoadingHotels(false);
    }
  };

  // =====================================================
  // FORM UPDATE
  // =====================================================

  const updateForm = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // =====================================================
  // FILTER
  // =====================================================

  const filteredHotels = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) {
      return hotels;
    }

    return hotels.filter((hotel) => {
      const name = String(hotel?.name || "").toLowerCase();
      const city = String(hotel?.city || "").toLowerCase();
      const type = String(hotel?.type || "").toLowerCase();

      return (
        name.includes(value) ||
        city.includes(value) ||
        type.includes(value)
      );
    });
  }, [hotels, search]);

  // =====================================================
  // SELECT EXISTING HOTEL
  // =====================================================

  const handleSelectExistingHotel = (hotel) => {
    if (loading || isEditing) return;

    setSelectedExistingHotel(hotel);
  };

  // =====================================================
  // ATTACH EXISTING HOTEL TO TRIP
  // =====================================================

  const confirmExistingHotel = async () => {
    if (loading || isEditing) return;

    if (!tripId) {
      await swalError(
        "الرحلة مطلوبة",
        "يجب اختيار رحلة أولاً"
      );
      return;
    }

    if (!selectedExistingHotel?._id) {
      await swalError(
        "الفندق مطلوب",
        "اختر فندقًا أولاً"
      );
      return;
    }

    try {
      setLoading(true);

      const response = await api.post(
        "/hotels/attach-to-trip",
        {
          tripId,
          hotelId: selectedExistingHotel._id,
        }
      );

      if (typeof onSelect === "function") {
        await onSelect(
          response.data?.hotel || selectedExistingHotel
        );
      }

      if (typeof refresh === "function") {
        await refresh();
      }

      close();
    } catch (error) {
      const message =
        error.response?.data?.message ||
        "حدث خطأ أثناء إضافة الفندق إلى الرحلة";

      await swalError(
        "تعذر إضافة الفندق",
        message
      );

      if (error.response?.status === 409) {
        await loadHotels();
        setSelectedExistingHotel(null);
      }
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // VALIDATE FORM
  // =====================================================

  const validateForm = async () => {
    if (!form.name.trim()) {
      await swalError(
        "اسم الفندق مطلوب",
        "أدخل اسم الفندق"
      );
      return false;
    }

    if (!form.city.trim()) {
      await swalError(
        "المدينة مطلوبة",
        "أدخل المدينة"
      );
      return false;
    }

    return true;
  };

  // =====================================================
  // CREATE HOTEL + ATTACH TO TRIP
  // =====================================================

  const createHotel = async () => {
    if (loading || isEditing) return;

    if (!tripId) {
      await swalError(
        "الرحلة مطلوبة",
        "يجب اختيار رحلة أولاً"
      );
      return;
    }

    const isValid = await validateForm();

    if (!isValid) return;

    try {
      setLoading(true);

      const response = await api.post(
        "/hotels/create-for-trip",
        {
          tripId,
          name: form.name.trim(),
          city: form.city.trim(),
          type: form.type,
          note: form.note.trim(),
        }
      );

      const newHotel =
        response.data?.hotel ||
        response.data?.data ||
        response.data;

      if (typeof onSelect === "function") {
        await onSelect(newHotel);
      }

      if (typeof refresh === "function") {
        await refresh();
      }

      close();
    } catch (error) {
      await swalError(
        "تعذر إنشاء الفندق",
        error.response?.data?.message ||
        "حدث خطأ أثناء إنشاء الفندق وإضافته إلى الرحلة"
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // UPDATE EXISTING HOTEL
  // =====================================================

  const updateHotel = async () => {
    if (loading || !isEditing) return;

    if (!editingHotel?._id) {
      await swalError(
        "الفندق غير موجود",
        "تعذر تحديد الفندق المطلوب تعديله"
      );
      return;
    }

    const isValid = await validateForm();

    if (!isValid) return;

    try {
      setLoading(true);

      await api.put(
        `/hotels/${editingHotel._id}`,
        {
          name: form.name.trim(),
          city: form.city.trim(),
          type: form.type,
          note: form.note.trim(),
        }
      );

      if (typeof refresh === "function") {
        await refresh();
      }

      close();
    } catch (error) {
      await swalError(
        "تعذر تعديل الفندق",
        error.response?.data?.message ||
        "حدث خطأ أثناء تعديل بيانات الفندق"
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // SWITCH MODE
  // =====================================================

  const switchMode = (newMode) => {
    if (loading || isEditing) return;

    setMode(newMode);
  };

  // =====================================================
  // SHARED STYLES
  // =====================================================

  const inputClass = `
    h-12 w-full rounded-xl border border-slate-200
    bg-slate-50/70 py-3 pl-4 pr-10
    text-xs font-medium text-slate-700
    outline-none transition-all duration-200
    placeholder:text-slate-400
    hover:border-slate-300
    focus:border-[#2E72A8] focus:bg-white
    focus:ring-4 focus:ring-blue-50
    disabled:cursor-not-allowed disabled:opacity-60
  `;

  const saveButtonClass = `
    flex h-11 flex-1 items-center justify-center gap-2
    rounded-xl bg-gradient-to-l from-[#245f8d] to-[#2E72A8]
    px-5 text-xs font-extrabold text-white
    shadow-md shadow-blue-900/15
    transition-all duration-200
    hover:-translate-y-0.5 hover:shadow-lg
    disabled:cursor-not-allowed disabled:translate-y-0
    disabled:bg-none disabled:bg-slate-200
    disabled:text-slate-400 disabled:shadow-none
    sm:flex-none sm:min-w-[175px]
  `;

  // =====================================================
  // NO TRIP
  // =====================================================

  if (!tripId) {
    return (
      <div
        dir="rtl"
        className="
          fixed inset-0 z-[80]
          flex items-center justify-center
          bg-slate-950/50 p-4
          backdrop-blur-md
        "
      >
        <div
          className="
            relative w-full max-w-md
            overflow-hidden rounded-3xl
            border border-white/70
            bg-white
            shadow-[0_24px_80px_-20px_rgba(15,23,42,0.45)]
            animate-in fade-in zoom-in-95 duration-200
          "
        >
          <div className="h-1.5 bg-gradient-to-l from-[#2E72A8] via-blue-500 to-[#D17146]" />

          <div className="p-6 sm:p-7">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-orange-100 bg-orange-50 text-[#D17146]">
                <AlertCircle size={22} />
              </div>

              <div className="min-w-0 pt-0.5">
                <h2 className="text-sm font-extrabold text-slate-900">
                  لم يتم اختيار رحلة
                </h2>

                <p className="mt-2 text-xs leading-6 text-slate-500">
                  يجب اختيار رحلة أولاً حتى يمكن إدارة الفندق وربطه بها.
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 bg-slate-50/70 p-4 sm:px-6">
            <button
              type="button"
              onClick={close}
              className="
                flex h-11 w-full items-center justify-center gap-2
                rounded-xl bg-gradient-to-l from-[#245f8d] to-[#2E72A8]
                px-5 text-xs font-extrabold text-white
                shadow-sm transition-all duration-200
                hover:-translate-y-0.5 hover:shadow-md
              "
            >
              <X size={16} />
              إغلاق
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =====================================================
  // UI
  // =====================================================

  return (
    <div
      dir="rtl"
      className="
        fixed inset-0 z-[80]
        flex items-center justify-center
        bg-slate-950/50 p-3
        backdrop-blur-md sm:p-5
      "
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !loading
        ) {
          close();
        }
      }}
    >
      <div
        className="
          relative flex max-h-[94vh] w-full max-w-2xl flex-col
          overflow-hidden rounded-3xl
          border border-white/70 bg-slate-50
          shadow-[0_24px_80px_-20px_rgba(15,23,42,0.45)]
          animate-in fade-in zoom-in-95 duration-200
        "
      >
        {/* =================================================
            HEADER
        ================================================= */}

        <div className="relative shrink-0 overflow-hidden bg-gradient-to-l from-[#245f8d] via-[#2E72A8] to-[#367fb5]">
          {/* Decorative background */}

          <div className="pointer-events-none absolute -left-12 -top-16 h-40 w-40 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -left-5 -top-9 h-28 w-28 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-16 right-1/3 h-36 w-36 rounded-full bg-white/[0.04]" />
          <div className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-[#D17146]/20 blur-2xl" />

          <div className="relative z-10 px-5 pb-5 pt-6 sm:px-7">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-white shadow-lg shadow-blue-950/10 backdrop-blur-sm sm:h-14 sm:w-14">
                  {isEditing ? (
                    <Pencil size={24} strokeWidth={2} />
                  ) : (
                    <Hotel size={24} strokeWidth={2} />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                      {isEditing
                        ? "تعديل بيانات الفندق"
                        : "إضافة فندق للرحلة"}
                    </h2>

                    <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[9px] font-bold text-white/90">
                      إدارة الفنادق
                    </span>
                  </div>

                  <p className="mt-1.5 text-[11px] leading-5 text-blue-100/90 sm:text-xs">
                    {isEditing
                      ? "تعديل معلومات الفندق الحالي"
                      : "اختر فندقًا موجودًا أو أضف فندقًا جديدًا"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={close}
                disabled={loading}
                title="إغلاق"
                className="
                  flex h-10 w-10 shrink-0 items-center justify-center
                  rounded-xl border border-white/20 bg-white/10
                  text-white transition-all duration-200
                  hover:rotate-90 hover:border-white/40 hover:bg-white/20
                  disabled:cursor-not-allowed disabled:opacity-50
                "
              >
                <X size={19} />
              </button>
            </div>

            {/* =================================================
                MODE SWITCH - ADD ONLY
            ================================================= */}

            {!isEditing && (
              <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl border border-white/15 bg-black/[0.08] p-1.5">
                <button
                  type="button"
                  onClick={() => switchMode("existing")}
                  disabled={loading}
                  className={`
                    flex min-h-11 items-center justify-center gap-2
                    rounded-xl px-2.5 py-2.5 text-[10px] font-extrabold
                    transition-all duration-200 sm:text-xs
                    ${mode === "existing"
                      ? "bg-white text-[#2E72A8] shadow-md"
                      : "text-white/75 hover:bg-white/10 hover:text-white"
                    }
                  `}
                >
                  <Building2 size={15} />
                  <span>اختيار فندق موجود</span>
                </button>

                <button
                  type="button"
                  onClick={() => switchMode("new")}
                  disabled={loading}
                  className={`
                    flex min-h-11 items-center justify-center gap-2
                    rounded-xl px-2.5 py-2.5 text-[10px] font-extrabold
                    transition-all duration-200 sm:text-xs
                    ${mode === "new"
                      ? "bg-white text-[#2E72A8] shadow-md"
                      : "text-white/75 hover:bg-white/10 hover:text-white"
                    }
                  `}
                >
                  <Plus size={16} />
                  <span>إنشاء فندق جديد</span>
                </button>
              </div>
            )}
          </div>

          <div className="relative h-1 w-full bg-white/10">
            <div
              className={`
                absolute right-0 top-0 h-full rounded-l-full
                bg-gradient-to-l from-[#D17146] to-[#e8a077]
                transition-all duration-300
                ${isEditing
                  ? "w-full"
                  : mode === "existing"
                    ? "w-1/3"
                    : "w-2/3"
                }
              `}
            />
          </div>
        </div>

        {/* =================================================
            BODY
        ================================================= */}

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="space-y-5 p-4 sm:p-6">
            {/* =================================================
                EXISTING HOTELS
            ================================================= */}

            {!isEditing && mode === "existing" && (
              <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/[0.02]">
                <div className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-l from-blue-50/80 to-white px-4 py-4 sm:px-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white text-[#2E72A8] shadow-sm">
                    <Building2 size={18} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-slate-800">
                      الفنادق المتاحة
                    </h3>

                    <p className="mt-1 text-[10px] text-slate-400">
                      اختر فندقًا لم تتم إضافته إلى هذه الرحلة بعد
                    </p>
                  </div>

                  {!loadingHotels && (
                    <span className="mr-auto rounded-full border border-blue-100 bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#2E72A8]">
                      {filteredHotels.length}
                    </span>
                  )}
                </div>

                <div className="space-y-4 p-4 sm:p-5">
                  {/* Info */}

                  <div className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/60 px-3.5 py-3">
                    <AlertCircle
                      size={15}
                      className="mt-0.5 shrink-0 text-[#2E72A8]"
                    />

                    <p className="text-[10px] leading-5 text-blue-700">
                      اختر فندقًا مسجلاً مسبقًا وسيتم ربطه مباشرة بالرحلة الحالية.
                    </p>
                  </div>

                  {/* Search */}

                  <div>
                    <label className="mb-2.5 flex items-center gap-2 text-xs font-bold text-slate-700">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-[#2E72A8]">
                        <Search size={14} />
                      </span>

                      البحث عن فندق
                    </label>

                    <div className="relative">
                      <Search
                        size={16}
                        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        type="text"
                        placeholder="اسم الفندق أو المدينة..."
                        value={search}
                        onChange={(event) =>
                          setSearch(event.target.value)
                        }
                        disabled={loading}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {/* Hotel list */}

                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/60">
                    {loadingHotels ? (
                      <div className="flex min-h-[190px] flex-col items-center justify-center px-5 py-8">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50">
                          <Loader2
                            size={24}
                            className="animate-spin text-[#2E72A8]"
                          />
                        </div>

                        <p className="mt-3 text-xs font-bold text-slate-600">
                          جاري تحميل الفنادق...
                        </p>

                        <p className="mt-1 text-[10px] text-slate-400">
                          يرجى الانتظار قليلاً
                        </p>
                      </div>
                    ) : filteredHotels.length === 0 ? (
                      <div className="px-5 py-9 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-400">
                          <Hotel size={22} />
                        </div>

                        <p className="mt-3 text-xs font-extrabold text-slate-700">
                          لا توجد فنادق متاحة
                        </p>

                        <p className="mx-auto mt-1.5 max-w-xs text-[10px] leading-5 text-slate-400">
                          قد تكون جميع الفنادق الموجودة مضافة بالفعل إلى هذه الرحلة.
                        </p>

                        <button
                          type="button"
                          onClick={() => switchMode("new")}
                          disabled={loading}
                          className="
                            mt-4 inline-flex h-9 items-center justify-center
                            gap-2 rounded-xl bg-blue-50 px-4
                            text-[10px] font-extrabold text-[#2E72A8]
                            transition-colors hover:bg-blue-100
                          "
                        >
                          <Plus size={14} />
                          إنشاء فندق جديد
                        </button>
                      </div>
                    ) : (
                      <div className="max-h-[300px] space-y-1 overflow-y-auto p-2">
                        {filteredHotels.map((hotel) => {
                          const isSelected =
                            String(selectedExistingHotel?._id) ===
                            String(hotel?._id);

                          return (
                            <button
                              key={hotel?._id}
                              type="button"
                              onClick={() =>
                                handleSelectExistingHotel(hotel)
                              }
                              disabled={loading}
                              className={`
                                group flex w-full items-center gap-3
                                rounded-xl border p-3 text-right
                                transition-all duration-150
                                ${isSelected
                                  ? "border-blue-200 bg-blue-50 shadow-sm"
                                  : "border-transparent bg-white hover:border-slate-200 hover:bg-white"
                                }
                              `}
                            >
                              <div
                                className={`
                                  flex h-10 w-10 shrink-0 items-center
                                  justify-center rounded-xl transition-colors
                                  ${isSelected
                                    ? "bg-[#2E72A8] text-white shadow-sm"
                                    : "border border-slate-100 bg-slate-50 text-[#2E72A8] group-hover:bg-blue-50"
                                  }
                                `}
                              >
                                {isSelected ? (
                                  <Check
                                    size={18}
                                    strokeWidth={2.5}
                                  />
                                ) : (
                                  <Hotel size={18} />
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p
                                    className={`
                                      truncate text-xs font-extrabold
                                      ${isSelected
                                        ? "text-[#2E72A8]"
                                        : "text-slate-700"
                                      }
                                    `}
                                  >
                                    {hotel?.name || "فندق بدون اسم"}
                                  </p>

                                  {hotel?.type && (
                                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[9px] font-bold text-slate-500">
                                      {hotel.type}
                                    </span>
                                  )}
                                </div>

                                <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                                  <MapPin
                                    size={12}
                                    className="shrink-0 text-[#D17146]"
                                  />

                                  <span>
                                    {hotel?.city ||
                                      "المدينة غير محددة"}
                                  </span>
                                </div>
                              </div>

                              {isSelected && (
                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-[#2E72A8]">
                                  <Check
                                    size={15}
                                    strokeWidth={2.7}
                                  />
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Selected hotel */}

                  {selectedExistingHotel && (
                    <div className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 p-3.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-100 bg-white text-emerald-600">
                        <Check size={17} strokeWidth={2.7} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-semibold text-emerald-600">
                          الفندق المحدد
                        </p>

                        <p className="mt-1 truncate text-xs font-extrabold text-emerald-800">
                          {selectedExistingHotel?.name}
                        </p>
                      </div>

                      <span className="rounded-full bg-white px-2 py-1 text-[9px] font-bold text-emerald-600">
                        محدد
                      </span>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* =================================================
                CREATE / EDIT HOTEL
            ================================================= */}

            {(mode === "new" || isEditing) && (
              <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/[0.02]">
                <div className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-l from-blue-50/80 to-white px-4 py-4 sm:px-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white text-[#2E72A8] shadow-sm">
                    {isEditing ? (
                      <Pencil size={18} />
                    ) : (
                      <Sparkles size={18} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-slate-800">
                      {isEditing
                        ? "تعديل الفندق"
                        : "إنشاء فندق جديد"}
                    </h3>

                    <p className="mt-1 text-[10px] text-slate-400">
                      {isEditing
                        ? "قم بتعديل بيانات الفندق ثم احفظ التغييرات"
                        : "أدخل بيانات الفندق لإضافته إلى الرحلة"}
                    </p>
                  </div>

                  <span className="mr-auto rounded-full border border-orange-100 bg-orange-50 px-2.5 py-1 text-[9px] font-bold text-[#D17146]">
                    {isEditing ? "تعديل" : "جديد"}
                  </span>
                </div>

                <div className="space-y-5 p-4 sm:p-5">
                  {/* Info */}

                  <div className="flex items-start gap-2.5 rounded-xl border border-orange-100 bg-orange-50/60 px-3.5 py-3">
                    {isEditing ? (
                      <Pencil
                        size={15}
                        className="mt-0.5 shrink-0 text-[#D17146]"
                      />
                    ) : (
                      <Sparkles
                        size={15}
                        className="mt-0.5 shrink-0 text-[#D17146]"
                      />
                    )}

                    <p className="text-[10px] leading-5 text-orange-800">
                      {isEditing
                        ? "سيتم حفظ التعديلات على بيانات الفندق الحالي."
                        : "سيتم إنشاء الفندق وإضافته مباشرة إلى الرحلة الحالية."}
                    </p>
                  </div>

                  {/* NAME */}

                  <div>
                    <label className="mb-2.5 flex items-center gap-2 text-xs font-bold text-slate-700">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-[#2E72A8]">
                        <Hotel size={14} />
                      </span>

                      اسم الفندق

                      <span className="text-[#D17146]">
                        *
                      </span>
                    </label>

                    <div className="relative">
                      <Hotel
                        size={16}
                        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        type="text"
                        placeholder="مثال: فندق تيسير الخيمة"
                        value={form.name}
                        onChange={(event) =>
                          updateForm(
                            "name",
                            event.target.value
                          )
                        }
                        disabled={loading}
                        autoFocus
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {/* CITY + TYPE */}

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    {/* CITY */}

                    <div>
                      <label className="mb-2.5 flex items-center gap-2 text-xs font-bold text-slate-700">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-50 text-[#D17146]">
                          <MapPin size={14} />
                        </span>

                        المدينة

                        <span className="text-[#D17146]">
                          *
                        </span>
                      </label>

                      <div className="relative">
                        <MapPin
                          size={16}
                          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                          type="text"
                          placeholder="مثال: مكة المكرمة"
                          value={form.city}
                          onChange={(event) =>
                            updateForm(
                              "city",
                              event.target.value
                            )
                          }
                          disabled={loading}
                          className={`
                            ${inputClass}
                            focus:border-[#D17146]
                            focus:ring-orange-50
                          `}
                        />
                      </div>
                    </div>

                    {/* TYPE */}

                    <div>
                      <label className="mb-2.5 flex items-center gap-2 text-xs font-bold text-slate-700">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-[#2E72A8]">
                          <Tag size={14} />
                        </span>

                        تصنيف الفندق
                      </label>

                      <div className="relative">
                        <select
                          value={form.type}
                          onChange={(event) =>
                            updateForm(
                              "type",
                              event.target.value
                            )
                          }
                          disabled={loading}
                          className="
                            h-12 w-full appearance-none rounded-xl
                            border border-slate-200 bg-slate-50/70
                            px-3 pl-10 text-xs font-medium text-slate-700
                            outline-none transition-all duration-200
                            hover:border-slate-300
                            focus:border-[#2E72A8] focus:bg-white
                            focus:ring-4 focus:ring-blue-50
                            disabled:cursor-not-allowed disabled:opacity-60
                          "
                        >
                          <option value="اقتصادي">
                            اقتصادي
                          </option>

                          <option value="متوسط">
                            متوسط
                          </option>

                          <option value="سياحي">
                            سياحي
                          </option>
                        </select>

                        <Tag
                          size={15}
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                      </div>
                    </div>
                  </div>

                  {/* NOTE */}

                  <div>
                    <label className="mb-2.5 flex items-center gap-2 text-xs font-bold text-slate-700">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                        <FileText size={14} />
                      </span>

                      ملاحظة الفندق

                      <span className="text-[10px] font-medium text-slate-400">
                        (اختياري)
                      </span>
                    </label>

                    <textarea
                      placeholder="أضف أي ملاحظات خاصة بالفندق..."
                      value={form.note}
                      onChange={(event) =>
                        updateForm(
                          "note",
                          event.target.value
                        )
                      }
                      disabled={loading}
                      rows={3}
                      className="
                        w-full resize-none rounded-xl
                        border border-slate-200 bg-slate-50/70
                        px-3.5 py-3 text-xs font-medium leading-6
                        text-slate-700 outline-none transition-all duration-200
                        placeholder:text-slate-400
                        hover:border-slate-300
                        focus:border-[#2E72A8] focus:bg-white
                        focus:ring-4 focus:ring-blue-50
                        disabled:cursor-not-allowed disabled:opacity-60
                      "
                    />
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>

        {/* =================================================
            FOOTER
        ================================================= */}

        <div className="shrink-0 border-t border-slate-200/80 bg-white px-4 py-4 shadow-[0_-5px_20px_-16px_rgba(15,23,42,0.2)] sm:px-6">
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-[10px] text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D17146]" />

              <span>
                {isEditing
                  ? "راجع البيانات قبل حفظ التعديلات"
                  : mode === "existing"
                    ? "اختر الفندق الذي تريد ربطه بالرحلة"
                    : "أكمل بيانات الفندق المطلوبة"}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              {/* CANCEL */}

              <button
                type="button"
                onClick={close}
                disabled={loading}
                className="
                  flex h-11 flex-1 items-center justify-center gap-2
                  rounded-xl border border-slate-200 bg-white px-5
                  text-xs font-bold text-slate-600
                  transition-all duration-200
                  hover:border-slate-300 hover:bg-slate-50
                  hover:text-slate-800
                  disabled:cursor-not-allowed disabled:opacity-50
                  sm:flex-none sm:min-w-[105px]
                "
              >
                <X size={15} />
                إلغاء
              </button>

              {/* ADD EXISTING HOTEL */}

              {!isEditing && mode === "existing" && (
                <button
                  type="button"
                  onClick={confirmExistingHotel}
                  disabled={
                    loading ||
                    loadingHotels ||
                    !tripId ||
                    !selectedExistingHotel?._id
                  }
                  className={saveButtonClass}
                >
                  {loading ? (
                    <>
                      <Loader2
                        size={16}
                        className="animate-spin"
                      />
                      جاري إضافة الفندق...
                    </>
                  ) : (
                    <>
                      <Check
                        size={16}
                        strokeWidth={2.5}
                      />
                      إضافة الفندق للرحلة
                    </>
                  )}
                </button>
              )}

              {/* CREATE OR EDIT HOTEL */}

              {(mode === "new" || isEditing) && (
                <button
                  type="button"
                  onClick={
                    isEditing
                      ? updateHotel
                      : createHotel
                  }
                  disabled={
                    loading ||
                    !form.name.trim() ||
                    !form.city.trim() ||
                    (!isEditing && !tripId)
                  }
                  className={saveButtonClass}
                >
                  {loading ? (
                    <>
                      <Loader2
                        size={16}
                        className="animate-spin"
                      />

                      {isEditing
                        ? "جاري حفظ التعديلات..."
                        : "جاري الإنشاء والإضافة..."}
                    </>
                  ) : (
                    <>
                      {isEditing ? (
                        <Check
                          size={16}
                          strokeWidth={2.5}
                        />
                      ) : (
                        <Plus
                          size={16}
                          strokeWidth={2.5}
                        />
                      )}

                      {isEditing
                        ? "حفظ التعديلات"
                        : "إنشاء وإضافة للرحلة"}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
