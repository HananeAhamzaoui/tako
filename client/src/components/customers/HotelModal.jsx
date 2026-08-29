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
} from "lucide-react";

import api from "../../api";

export default function HotelModal({
  close,
  refresh,
  onSelect,
  selectedHotel = null,
  tripId,
}) {
  // =====================================================
  // MODE
  // =====================================================

  const [mode, setMode] = useState("existing");

  // =====================================================
  // EXISTING HOTELS
  // =====================================================

  const [hotels, setHotels] = useState([]);

  const [loadingHotels, setLoadingHotels] = useState(true);

  const [search, setSearch] = useState("");

  const [selectedExistingHotel, setSelectedExistingHotel] =
    useState(selectedHotel);

  // =====================================================
  // CREATE FORM
  // =====================================================

  const [form, setForm] = useState({
    name: "",
    city: "",
    type: "اقتصادي",
    note: "",
  });

  // =====================================================
  // SAVE LOADING
  // =====================================================

  const [loading, setLoading] = useState(false);

  // =====================================================
  // LOAD HOTELS
  // =====================================================

  useEffect(() => {
    if (!tripId) {
      console.error("HotelModal: tripId is required");
      setLoadingHotels(false);
      return;
    }

    loadHotels();
  }, [tripId]);

  // =====================================================
  // LOAD AVAILABLE HOTELS
  // =====================================================

  const loadHotels = async () => {
    if (!tripId) {
      console.error("HotelModal: Cannot load hotels without tripId");
      setHotels([]);
      setLoadingHotels(false);
      return;
    }

    try {
      setLoadingHotels(true);

      // =================================================
      // GET ALL MASTER HOTELS
      // =================================================

      const hotelsResponse = await api.get("/hotels");

      const allHotels = Array.isArray(hotelsResponse.data)
        ? hotelsResponse.data
        : Array.isArray(hotelsResponse.data?.hotels)
          ? hotelsResponse.data.hotels
          : [];

      // =================================================
      // GET HOTELS ALREADY ATTACHED TO THIS TRIP
      // =================================================

      const tripHotelsResponse = await api.get(`/hotels/trip/${tripId}`);

      const currentTripHotels = Array.isArray(tripHotelsResponse.data)
        ? tripHotelsResponse.data
        : [];

      // =================================================
      // EXTRACT ATTACHED HOTEL IDS
      // =================================================

      const usedHotelIds = new Set(
        currentTripHotels
          .map((item) => {
            return item?.hotel?._id || item?.hotelId?._id || item?.hotelId;
          })
          .filter(Boolean)
          .map(String),
      );

      // =================================================
      // ONLY SHOW HOTELS NOT ALREADY IN THIS TRIP
      // =================================================

      const availableHotels = allHotels.filter(
        (hotel) => !usedHotelIds.has(String(hotel?._id)),
      );

      setHotels(availableHotels);
    } catch (error) {
      console.error(
        "GET AVAILABLE HOTELS ERROR:",
        error.response?.data || error.message,
      );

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
        name.includes(value) || city.includes(value) || type.includes(value)
      );
    });
  }, [hotels, search]);

  // =====================================================
  // SELECT EXISTING HOTEL
  // =====================================================

  const handleSelectExistingHotel = (hotel) => {
    if (loading) return;

    setSelectedExistingHotel(hotel);
  };

  // =====================================================
  // ATTACH EXISTING HOTEL TO TRIP
  // =====================================================

  const confirmExistingHotel = async () => {
    if (loading) return;

    // =================================================
    // TRIP IS REQUIRED
    // =================================================

    if (!tripId) {
      alert("يجب اختيار رحلة أولاً");
      console.error("HotelModal: tripId is missing while attaching hotel");
      return;
    }

    // =================================================
    // HOTEL IS REQUIRED
    // =================================================

    if (!selectedExistingHotel?._id) {
      alert("اختر فندقًا أولاً");
      return;
    }

    try {
      setLoading(true);

      console.log("ATTACH EXISTING HOTEL:", {
        tripId,
        hotelId: selectedExistingHotel._id,
      });

      // =================================================
      // ACTUALLY ATTACH HOTEL TO TRIP
      // =================================================

      const response = await api.post("/hotels/attach-to-trip", {
        tripId,
        hotelId: selectedExistingHotel._id,
      });

      console.log("HOTEL ATTACHED SUCCESSFULLY:", response.data);

      // =================================================
      // INFORM PARENT
      // =================================================

      if (typeof onSelect === "function") {
        await onSelect(response.data?.hotel || selectedExistingHotel);
      }

      // =================================================
      // REFRESH PARENT
      // =================================================

      if (typeof refresh === "function") {
        await refresh();
      }

      // =================================================
      // CLOSE
      // =================================================

      close();
    } catch (error) {
      console.error(
        "ATTACH HOTEL ERROR:",
        error.response?.data || error.message,
      );

      const message =
        error.response?.data?.message ||
        "حدث خطأ أثناء إضافة الفندق إلى الرحلة";

      alert(message);

      // =================================================
      // IF ALREADY ATTACHED
      // =================================================

      if (error.response?.status === 409) {
        await loadHotels();
        setSelectedExistingHotel(null);
      }
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // CREATE HOTEL + ATTACH TO TRIP
  // =====================================================

  const createHotel = async () => {
    if (loading) return;

    // =================================================
    // TRIP REQUIRED
    // =================================================

    if (!tripId) {
      alert("يجب اختيار رحلة أولاً");
      console.error("HotelModal: tripId is missing while creating hotel");
      return;
    }

    // =================================================
    // NAME
    // =================================================

    if (!form.name.trim()) {
      alert("أدخل اسم الفندق");
      return;
    }

    // =================================================
    // CITY
    // =================================================

    if (!form.city.trim()) {
      alert("أدخل المدينة");
      return;
    }

    try {
      setLoading(true);

      console.log("CREATE HOTEL FOR TRIP:", {
        tripId,
        name: form.name.trim(),
        city: form.city.trim(),
        type: form.type,
      });

      // =================================================
      // CREATE + ATTACH IN ONE REQUEST
      // =================================================

      const response = await api.post("/hotels/create-for-trip", {
        tripId,
        name: form.name.trim(),
        city: form.city.trim(),
        type: form.type,
        note: form.note.trim(),
      });

      console.log("HOTEL CREATED AND ATTACHED:", response.data);

      const newHotel =
        response.data?.hotel || response.data?.data || response.data;

      // =================================================
      // INFORM PARENT
      // =================================================

      if (typeof onSelect === "function") {
        await onSelect(newHotel);
      }

      // =================================================
      // REFRESH
      // =================================================

      if (typeof refresh === "function") {
        await refresh();
      }

      // =================================================
      // CLOSE
      // =================================================

      close();
    } catch (error) {
      console.error(
        "CREATE HOTEL FOR TRIP ERROR:",
        error.response?.data || error.message,
      );

      alert(
        error.response?.data?.message ||
          "حدث خطأ أثناء إنشاء الفندق وإضافته إلى الرحلة",
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // SWITCH MODE
  // =====================================================

  const switchMode = (newMode) => {
    if (loading) return;

    setMode(newMode);
  };

  // =====================================================
  // NO TRIP
  // =====================================================

  if (!tripId) {
    return (
      <div
        dir="rtl"
        className="
          fixed
          inset-0
          z-[80]
          flex
          items-center
          justify-center
          bg-slate-950/55
          p-4
          backdrop-blur-[3px]
        "
      >
        <div
          className="
            w-full
            max-w-md
            overflow-hidden
            rounded-[28px]
            border
            border-white/70
            bg-white
            shadow-[0_25px_80px_rgba(15,23,42,0.20)]
          "
        >
          <div className="p-6">
            <div className="flex items-start gap-3">
              <div
                className="
                  flex
                  h-11
                  w-11
                  shrink-0
                  items-center
                  justify-center
                  rounded-2xl
                  bg-orange-50
                  text-orange-500
                "
              >
                <AlertCircle size={22} />
              </div>

              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-slate-800">
                  لم يتم اختيار رحلة
                </h2>

                <p className="mt-1 text-[11px] leading-5 text-slate-400">
                  يجب اختيار رحلة أولاً حتى يمكن إضافة الفندق وربطه بها.
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 bg-slate-50/60 p-4">
            <button
              type="button"
              onClick={close}
              className="
                flex
                h-11
                w-full
                items-center
                justify-center
                rounded-xl
                bg-slate-800
                px-5
                text-[11px]
                font-extrabold
                text-white
                transition-all
                hover:bg-slate-900
              "
            >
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
        fixed
        inset-0
        z-[80]
        flex
        items-center
        justify-center
        bg-slate-950/55
        p-4
        backdrop-blur-[3px]
      "
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          close();
        }
      }}
    >
      <div
        className="
          relative
          w-full
          max-w-xl
          overflow-hidden
          rounded-[28px]
          border
          border-white/70
          bg-white
          shadow-[0_25px_80px_rgba(15,23,42,0.20)]
          animate-in
          fade-in
          zoom-in-95
          duration-200
        "
      >
        {/* =================================================
            TOP
        ================================================= */}

        <div
          className="
            absolute
            inset-x-0
            top-0
            h-1.5
            bg-gradient-to-l
            from-blue-700
            via-blue-500
            to-orange-500
          "
        />

        {/* =================================================
            HEADER
        ================================================= */}

        <div
          className="
            relative
            border-b
            border-slate-100
            px-5
            pb-5
            pt-6
            sm:px-7
          "
        >
          <button
            type="button"
            onClick={close}
            disabled={loading}
            className="
              absolute
              left-5
              top-5
              flex
              h-9
              w-9
              items-center
              justify-center
              rounded-xl
              border
              border-slate-200
              bg-slate-50
              text-slate-400
              transition-all
              hover:border-slate-300
              hover:bg-slate-100
              hover:text-slate-700
              disabled:cursor-not-allowed
              disabled:opacity-40
            "
          >
            <X size={17} strokeWidth={2.2} />
          </button>

          <div className="flex items-center gap-3.5 pl-10">
            <div
              className="
                flex
                h-12
                w-12
                shrink-0
                items-center
                justify-center
                rounded-2xl
                bg-gradient-to-br
                from-blue-600
                to-blue-700
                text-white
                shadow-[0_8px_22px_rgba(37,99,235,0.20)]
              "
            >
              <Hotel size={22} strokeWidth={2.1} />
            </div>

            <div>
              <h2
                className="
                  text-lg
                  font-extrabold
                  tracking-tight
                  text-slate-900
                "
              >
                إضافة فندق للرحلة
              </h2>

              <p className="mt-1 text-[11px] leading-5 text-slate-400">
                اختر فندقًا موجودًا أو أنشئ فندقًا جديدًا
              </p>

              {/* TRIP ID DEBUG / CONFIRMATION */}

              <div className="mt-1.5 flex items-center gap-1.5">
                <Check size={11} className="text-emerald-500" strokeWidth={3} />

                <span className="text-[9px] font-semibold text-emerald-600">
                  الرحلة محددة
                </span>
              </div>
            </div>
          </div>

          {/* =================================================
              MODE SWITCH
          ================================================= */}

          <div
            className="
              mt-5
              grid
              grid-cols-2
              gap-2
              rounded-2xl
              bg-slate-100
              p-1
            "
          >
            <button
              type="button"
              onClick={() => switchMode("existing")}
              disabled={loading}
              className={`
                flex
                items-center
                justify-center
                gap-2
                rounded-xl
                px-3
                py-2.5
                text-[10px]
                font-extrabold
                transition-all
                ${
                  mode === "existing"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-400 hover:text-slate-600"
                }
              `}
            >
              <Building2 size={15} strokeWidth={2.2} />
              <span>اختيار فندق موجود</span>
            </button>

            <button
              type="button"
              onClick={() => switchMode("new")}
              disabled={loading}
              className={`
                flex
                items-center
                justify-center
                gap-2
                rounded-xl
                px-3
                py-2.5
                text-[10px]
                font-extrabold
                transition-all
                ${
                  mode === "new"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-400 hover:text-slate-600"
                }
              `}
            >
              <Plus size={15} strokeWidth={2.2} />
              <span>إنشاء فندق جديد</span>
            </button>
          </div>
        </div>

        {/* =================================================
            BODY
        ================================================= */}

        <div
          className="
            max-h-[65vh]
            overflow-y-auto
            px-5
            py-6
            sm:px-7
          "
        >
          {/* =================================================
              EXISTING
          ================================================= */}

          {mode === "existing" && (
            <div className="space-y-4">
              <div
                className="
                  flex
                  items-start
                  gap-2.5
                  rounded-2xl
                  border
                  border-blue-100
                  bg-blue-50/70
                  px-3.5
                  py-3
                "
              >
                <Building2
                  size={15}
                  className="mt-0.5 shrink-0 text-blue-500"
                />

                <p className="text-[10px] leading-5 text-blue-700">
                  اختر فندقًا مسجلاً مسبقًا وسيتم ربطه مباشرة بالرحلة الحالية.
                </p>
              </div>

              {/* SEARCH */}

              <div>
                <label
                  className="
                    mb-2
                    flex
                    items-center
                    gap-1.5
                    text-[11px]
                    font-bold
                    text-slate-700
                  "
                >
                  <Search size={14} className="text-blue-500" />
                  البحث عن فندق
                </label>

                <div className="relative">
                  <Search
                    size={16}
                    className="
                      pointer-events-none
                      absolute
                      right-3.5
                      top-1/2
                      -translate-y-1/2
                      text-slate-300
                    "
                  />

                  <input
                    type="text"
                    placeholder="اسم الفندق أو المدينة..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    disabled={loading}
                    className="
                      w-full
                      rounded-2xl
                      border
                      border-slate-200
                      bg-slate-50/70
                      py-3
                      pl-3
                      pr-10
                      text-xs
                      font-medium
                      text-slate-800
                      outline-none
                      transition-all
                      placeholder:text-slate-300
                      focus:border-blue-400
                      focus:bg-white
                      focus:ring-4
                      focus:ring-blue-500/10
                    "
                  />
                </div>
              </div>

              {/* LIST */}

              <div
                className="
                  overflow-hidden
                  rounded-2xl
                  border
                  border-slate-200
                  bg-slate-50/50
                "
              >
                {loadingHotels ? (
                  <div className="flex flex-col items-center justify-center px-5 py-10">
                    <Loader2 size={24} className="animate-spin text-blue-500" />

                    <p className="mt-3 text-[10px] font-semibold text-slate-400">
                      جاري تحميل الفنادق...
                    </p>
                  </div>
                ) : filteredHotels.length === 0 ? (
                  <div className="px-5 py-10 text-center">
                    <div
                      className="
                        mx-auto
                        flex
                        h-11
                        w-11
                        items-center
                        justify-center
                        rounded-2xl
                        bg-slate-100
                        text-slate-400
                      "
                    >
                      <Hotel size={20} />
                    </div>

                    <p className="mt-3 text-xs font-extrabold text-slate-600">
                      لا توجد فنادق متاحة
                    </p>

                    <p className="mt-1 text-[10px] text-slate-400">
                      جميع الفنادق الموجودة قد تكون مضافة بالفعل إلى هذه الرحلة.
                    </p>

                    <button
                      type="button"
                      onClick={() => switchMode("new")}
                      disabled={loading}
                      className="
                        mt-4
                        inline-flex
                        items-center
                        gap-1.5
                        rounded-xl
                        bg-blue-600
                        px-4
                        py-2
                        text-[10px]
                        font-extrabold
                        text-white
                        hover:bg-blue-700
                      "
                    >
                      <Plus size={13} />
                      إنشاء فندق جديد
                    </button>
                  </div>
                ) : (
                  <div className="max-h-[300px] overflow-y-auto p-2">
                    {filteredHotels.map((hotel) => {
                      const isSelected =
                        String(selectedExistingHotel?._id) ===
                        String(hotel?._id);

                      return (
                        <button
                          key={hotel?._id}
                          type="button"
                          onClick={() => handleSelectExistingHotel(hotel)}
                          disabled={loading}
                          className={`
                            mb-1
                            flex
                            w-full
                            items-center
                            gap-3
                            rounded-xl
                            border
                            px-3
                            py-3
                            text-right
                            transition-all
                            last:mb-0
                            ${
                              isSelected
                                ? "border-blue-300 bg-blue-50 shadow-sm"
                                : "border-transparent bg-white hover:border-slate-200 hover:bg-slate-50"
                            }
                          `}
                        >
                          <div
                            className={`
                              flex
                              h-10
                              w-10
                              shrink-0
                              items-center
                              justify-center
                              rounded-xl
                              ${
                                isSelected
                                  ? "bg-blue-600 text-white"
                                  : "bg-blue-50 text-blue-500"
                              }
                            `}
                          >
                            {isSelected ? (
                              <Check size={18} strokeWidth={2.7} />
                            ) : (
                              <Hotel size={18} />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p
                                className={`
                                  truncate
                                  text-[11px]
                                  font-extrabold
                                  ${
                                    isSelected
                                      ? "text-blue-700"
                                      : "text-slate-700"
                                  }
                                `}
                              >
                                {hotel?.name || "فندق بدون اسم"}
                              </p>

                              {hotel?.type && (
                                <span
                                  className="
                                    shrink-0
                                    rounded-full
                                    bg-slate-100
                                    px-2
                                    py-0.5
                                    text-[8px]
                                    font-bold
                                    text-slate-400
                                  "
                                >
                                  {hotel.type}
                                </span>
                              )}
                            </div>

                            <div
                              className="
                                mt-1
                                flex
                                items-center
                                gap-1
                                text-[9px]
                                font-medium
                                text-slate-400
                              "
                            >
                              <MapPin size={11} className="text-orange-400" />

                              <span>{hotel?.city || "المدينة غير محددة"}</span>
                            </div>
                          </div>

                          {isSelected && (
                            <Check
                              size={17}
                              className="shrink-0 text-blue-600"
                              strokeWidth={2.8}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* SELECTED */}

              {selectedExistingHotel && (
                <div
                  className="
                    flex
                    items-center
                    gap-2.5
                    rounded-2xl
                    border
                    border-emerald-100
                    bg-emerald-50/70
                    px-3.5
                    py-3
                  "
                >
                  <div
                    className="
                      flex
                      h-8
                      w-8
                      shrink-0
                      items-center
                      justify-center
                      rounded-xl
                      bg-emerald-100
                      text-emerald-600
                    "
                  >
                    <Check size={15} strokeWidth={2.7} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-[9px] font-semibold text-emerald-600">
                      الفندق المحدد
                    </p>

                    <p className="mt-0.5 truncate text-[11px] font-extrabold text-emerald-800">
                      {selectedExistingHotel?.name}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =================================================
              NEW
          ================================================= */}

          {mode === "new" && (
            <div className="space-y-5">
              <div
                className="
                  flex
                  items-start
                  gap-2.5
                  rounded-2xl
                  border
                  border-orange-100
                  bg-orange-50/70
                  px-3.5
                  py-3
                "
              >
                <Sparkles
                  size={15}
                  className="mt-0.5 shrink-0 text-orange-500"
                />

                <p className="text-[10px] leading-5 text-orange-700">
                  سيتم إنشاء الفندق وإضافته مباشرة إلى الرحلة الحالية.
                </p>
              </div>

              {/* NAME */}

              <div>
                <label className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <Hotel size={14} className="text-blue-500" />
                  اسم الفندق
                  <span className="text-orange-500">*</span>
                </label>

                <div className="relative">
                  <Hotel
                    size={16}
                    className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-300"
                  />

                  <input
                    type="text"
                    placeholder="مثال: فندق دار الإيمان"
                    value={form.name}
                    onChange={(event) => updateForm("name", event.target.value)}
                    disabled={loading}
                    autoFocus
                    className="
                      w-full
                      rounded-2xl
                      border
                      border-slate-200
                      bg-slate-50/70
                      py-3
                      pl-3
                      pr-10
                      text-xs
                      font-medium
                      text-slate-800
                      outline-none
                      focus:border-blue-400
                      focus:bg-white
                      focus:ring-4
                      focus:ring-blue-500/10
                    "
                  />
                </div>
              </div>

              {/* CITY + TYPE */}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                    <MapPin size={14} className="text-orange-500" />
                    المدينة
                    <span className="text-orange-500">*</span>
                  </label>

                  <div className="relative">
                    <MapPin
                      size={16}
                      className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-300"
                    />

                    <input
                      type="text"
                      placeholder="مثال: مكة المكرمة"
                      value={form.city}
                      onChange={(event) =>
                        updateForm("city", event.target.value)
                      }
                      disabled={loading}
                      className="
                        w-full
                        rounded-2xl
                        border
                        border-slate-200
                        bg-slate-50/70
                        py-3
                        pl-3
                        pr-10
                        text-xs
                        font-medium
                        text-slate-800
                        outline-none
                        focus:border-orange-400
                        focus:bg-white
                        focus:ring-4
                        focus:ring-orange-500/10
                      "
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                    <Tag size={14} className="text-blue-500" />
                    تصنيف الفندق
                  </label>

                  <select
                    value={form.type}
                    onChange={(event) => updateForm("type", event.target.value)}
                    disabled={loading}
                    className="
                      w-full
                      rounded-2xl
                      border
                      border-slate-200
                      bg-slate-50/70
                      py-3
                      px-3
                      text-xs
                      font-medium
                      text-slate-800
                      outline-none
                      focus:border-blue-400
                      focus:bg-white
                      focus:ring-4
                      focus:ring-blue-500/10
                    "
                  >
                    <option value="اقتصادي">اقتصادي</option>
                    <option value="متوسط">متوسط</option>
                    <option value="سياحي">سياحي</option>
                  </select>
                </div>
              </div>

              {/* NOTE */}

              <div>
                <label className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <FileText size={14} className="text-slate-400" />
                  ملاحظة الفندق
                  <span className="mr-1 text-[9px] font-normal text-slate-400">
                    اختياري
                  </span>
                </label>

                <textarea
                  placeholder="أضف أي ملاحظات خاصة بالفندق..."
                  value={form.note}
                  onChange={(event) => updateForm("note", event.target.value)}
                  disabled={loading}
                  rows={4}
                  className="
                    w-full
                    resize-none
                    rounded-2xl
                    border
                    border-slate-200
                    bg-slate-50/70
                    px-3
                    py-3
                    text-xs
                    font-medium
                    leading-6
                    text-slate-800
                    outline-none
                    focus:border-blue-400
                    focus:bg-white
                    focus:ring-4
                    focus:ring-blue-500/10
                  "
                />
              </div>
            </div>
          )}
        </div>

        {/* =================================================
            FOOTER
        ================================================= */}

        <div
          className="
            flex
            flex-col-reverse
            gap-2.5
            border-t
            border-slate-100
            bg-slate-50/60
            px-5
            py-4
            sm:flex-row
            sm:justify-start
            sm:px-7
          "
        >
          {/* CANCEL */}

          <button
            type="button"
            onClick={close}
            disabled={loading}
            className="
              inline-flex
              h-11
              items-center
              justify-center
              gap-2
              rounded-xl
              border
              border-slate-200
              bg-white
              px-5
              text-[11px]
              font-bold
              text-slate-600
              hover:bg-slate-50
              disabled:opacity-50
            "
          >
            إلغاء
          </button>

          {/* EXISTING */}

          {mode === "existing" && (
            <button
              type="button"
              onClick={confirmExistingHotel}
              disabled={
                loading ||
                loadingHotels ||
                !tripId ||
                !selectedExistingHotel?._id
              }
              className="
                inline-flex
                h-11
                flex-1
                items-center
                justify-center
                gap-2
                rounded-xl
                bg-gradient-to-l
                from-blue-600
                to-blue-700
                px-6
                text-[11px]
                font-extrabold
                text-white
                shadow-[0_7px_20px_rgba(37,99,235,0.20)]
                transition-all
                hover:-translate-y-0.5
                hover:from-blue-700
                hover:to-blue-800
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  جاري إضافة الفندق...
                </>
              ) : (
                <>
                  <Check size={15} strokeWidth={2.7} />
                  إضافة الفندق للرحلة
                </>
              )}
            </button>
          )}

          {/* NEW */}

          {mode === "new" && (
            <button
              type="button"
              onClick={createHotel}
              disabled={
                loading || !tripId || !form.name.trim() || !form.city.trim()
              }
              className="
                inline-flex
                h-11
                flex-1
                items-center
                justify-center
                gap-2
                rounded-xl
                bg-gradient-to-l
                from-blue-600
                to-blue-700
                px-6
                text-[11px]
                font-extrabold
                text-white
                shadow-[0_7px_20px_rgba(37,99,235,0.20)]
                transition-all
                hover:-translate-y-0.5
                hover:from-blue-700
                hover:to-blue-800
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  جاري الإنشاء والإضافة...
                </>
              ) : (
                <>
                  <Plus size={15} strokeWidth={2.7} />
                  إنشاء وإضافة للرحلة
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
