import { useEffect, useState } from "react";
import {
  Banknote,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  FileText,
  Landmark,
  ReceiptText,
  UserRound,
  Wallet,
  X,
} from "lucide-react";

import api from "../../api";

// =====================================================
// BRAND COLORS
// =====================================================

const ORANGE = "#d17146";
const BLUE = "#2e72a8";

// =====================================================
// BANKS
// =====================================================

const BANKS = [
  "Attijariwafa Bank",
  "Banque Populaire",
  "Bank of Africa",
  "BMCI",
  "CIH Bank",
  "Crédit du Maroc",
  "Société Générale Maroc",
  "Al Barid Bank",
  "Umnia Bank",
  "CFG Bank",
];

// =====================================================
// PAYMENT METHODS
// =====================================================

const METHODS = [
  {
    value: "espece",
    label: "نقدًا",
  },
  {
    value: "cheque",
    label: "شيك",
  },
  {
    value: "virement",
    label: "تحويل بنكي",
  },
  {
    value: "versement",
    label: "إيداع بنكي",
  },
];

// =====================================================
// NUMBER TO FRENCH WORDS
// =====================================================

function numberToFrenchWords(number) {
  if (number === null || number === undefined || number === "") {
    return "";
  }

  number = Number(number);

  if (Number.isNaN(number)) {
    return "";
  }

  if (number === 0) {
    return "Zéro dirham";
  }

  const units = [
    "zéro",
    "un",
    "deux",
    "trois",
    "quatre",
    "cinq",
    "six",
    "sept",
    "huit",
    "neuf",
    "dix",
    "onze",
    "douze",
    "treize",
    "quatorze",
    "quinze",
    "seize",
  ];

  function underHundred(n) {
    if (n <= 16) {
      return units[n];
    }

    if (n < 20) {
      return `dix-${units[n - 10]}`;
    }

    const tens = Math.floor(n / 10);
    const rest = n % 10;

    const tensWords = {
      2: "vingt",
      3: "trente",
      4: "quarante",
      5: "cinquante",
      6: "soixante",
      7: "soixante-dix",
      8: "quatre-vingt",
      9: "quatre-vingt-dix",
    };

    if (tens === 7 || tens === 9) {
      return `${tensWords[tens]}-${underHundred(rest + 10)}`;
    }

    if (rest === 0) {
      return tensWords[tens];
    }

    if (rest === 1 && tens !== 8) {
      return `${tensWords[tens]} et un`;
    }

    return `${tensWords[tens]}-${units[rest]}`;
  }

  function underThousand(n) {
    if (n < 100) {
      return underHundred(n);
    }

    const hundreds = Math.floor(n / 100);
    const rest = n % 100;

    let result =
      hundreds === 1 ? "cent" : `${units[hundreds]} cent`;

    if (rest === 0 && hundreds > 1) {
      result += "s";
    }

    if (rest > 0) {
      result += ` ${underHundred(rest)}`;
    }

    return result;
  }

  function convert(n) {
    if (n < 1000) {
      return underThousand(n);
    }

    if (n < 1000000) {
      const thousands = Math.floor(n / 1000);
      const rest = n % 1000;

      let result =
        thousands === 1
          ? "mille"
          : `${convert(thousands)} mille`;

      if (rest > 0) {
        result += ` ${underThousand(rest)}`;
      }

      return result;
    }

    if (n < 1000000000) {
      const millions = Math.floor(n / 1000000);
      const rest = n % 1000000;

      let result =
        millions === 1
          ? "un million"
          : `${convert(millions)} millions`;

      if (rest > 0) {
        result += ` ${convert(rest)}`;
      }

      return result;
    }

    return String(n);
  }

  const whole = Math.floor(number);
  const cents = Math.round((number - whole) * 100);

  let result = convert(whole);

  result += whole > 1 ? " dirhams" : " dirham";

  if (cents > 0) {
    result += ` et ${convert(cents)}`;
    result += cents > 1 ? " centimes" : " centime";
  }

  return result.charAt(0).toUpperCase() + result.slice(1);
}

// =====================================================
// COMPONENT
// =====================================================

export default function PaymentModal({
  account,
  payment = null,
  onClose,
  onSaved,
}) {
  const isEditing = Boolean(payment);

  // =====================================================
  // RESPONSIBLE CUSTOMER
  // =====================================================

  const customer = account?.responsibleCustomerId;

  const customerName = customer
    ? `${customer.frFirstName || customer.arFirstName || ""} ${customer.frLastName || customer.arLastName || ""
      }`.trim()
    : "";

  // =====================================================
  // STATE
  // =====================================================

  const [paidBy, setPaidBy] = useState(
    payment?.paidBy || customerName || "",
  );

  const [receivedBy, setReceivedBy] = useState(
    payment?.receivedBy || "",
  );

  const [method, setMethod] = useState(
    payment?.method || "",
  );

  const [amount, setAmount] = useState(
    payment?.amount ?? "",
  );

  const [amountInWords, setAmountInWords] = useState(
    payment?.amountInWords || "",
  );

  const [paymentDate, setPaymentDate] = useState(
    payment?.paymentDate
      ? new Date(payment.paymentDate)
        .toISOString()
        .split("T")[0]
      : new Date().toISOString().split("T")[0],
  );

  const [bank, setBank] = useState(
    payment?.bank || "",
  );

  const [reference, setReference] = useState(
    payment?.reference || "",
  );

  const [chequeNumber, setChequeNumber] = useState(
    payment?.chequeNumber || "",
  );

  const [note, setNote] = useState(
    payment?.note || "",
  );

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  // =====================================================
  // AUTO AMOUNT IN WORDS
  // =====================================================

  useEffect(() => {
    if (!amount) {
      setAmountInWords("");
      return;
    }

    setAmountInWords(numberToFrenchWords(amount));
  }, [amount]);

  // =====================================================
  // METHOD CHANGE
  // =====================================================

  const handleMethodChange = (value) => {
    setMethod(value);

    if (value === "espece") {
      setBank("");
      setReference("");
      setChequeNumber("");
    }

    if (value === "cheque") {
      setReference("");
    }

    if (value === "virement" || value === "versement") {
      setChequeNumber("");
    }
  };

  // =====================================================
  // SUBMIT
  // =====================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (!paidBy.trim()) {
      setError("يرجى إدخال اسم الدافع.");
      return;
    }

    if (!receivedBy.trim()) {
      setError("يرجى إدخال اسم الشخص الذي استلم الدفعة.");
      return;
    }

    if (!method) {
      setError("يرجى اختيار طريقة الدفع.");
      return;
    }

    if (!amount || Number(amount) <= 0) {
      setError("يرجى إدخال مبلغ صحيح.");
      return;
    }

    if (
      method === "cheque" ||
      method === "virement" ||
      method === "versement"
    ) {
      if (!bank) {
        setError("يرجى اختيار البنك.");
        return;
      }
    }

    if (method === "cheque" && !chequeNumber.trim()) {
      setError("يرجى إدخال رقم الشيك.");
      return;
    }

    if (
      (method === "virement" ||
        method === "versement") &&
      !reference.trim()
    ) {
      setError("يرجى إدخال مرجع العملية.");
      return;
    }

    if (!amountInWords.trim()) {
      setError("المبلغ بالحروف إجباري.");
      return;
    }

    try {
      setLoading(true);

      const data = {
        accountId: account._id,

        paidBy: paidBy.trim(),

        receivedBy: receivedBy.trim(),

        amount: Number(amount),

        amountInWords: amountInWords.trim(),

        method,

        paymentDate,

        bank:
          method === "cheque" ||
            method === "virement" ||
            method === "versement"
            ? bank
            : null,

        reference:
          method === "virement" ||
            method === "versement"
            ? reference.trim()
            : "",

        chequeNumber:
          method === "cheque"
            ? chequeNumber.trim()
            : null,

        note: note.trim(),
      };

      let response;

      if (isEditing) {
        response = await api.put(
          `/payments/${payment._id}`,
          data,
        );
      } else {
        response = await api.post(
          "/payments",
          data,
        );
      }

      onSaved(response.data);
    } catch (err) {
      console.error(
        "PAYMENT SAVE ERROR:",
        err,
      );

      setError(
        err.response?.data?.message ||
        "حدث خطأ أثناء حفظ الدفعة.",
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // STYLES
  // =====================================================

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#2e72a8] focus:ring-4 focus:ring-[#2e72a8]/10";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700";

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
    >
      <div className="flex w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">

        {/* =================================================
            HEADER
        ================================================= */}

        <div
          className="relative overflow-hidden px-6 py-5"
          style={{
            background:
              "linear-gradient(135deg, #2e72a8 0%, #245f8d 100%)",
          }}
        >
          <div className="absolute -left-10 -top-16 h-40 w-40 rounded-full bg-white/10" />

          <div className="absolute -bottom-20 right-20 h-36 w-36 rounded-full bg-[#d17146]/20" />

          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 shadow-inner ring-1 ring-white/20">
                <ReceiptText
                  size={24}
                  strokeWidth={1.8}
                  className="text-white"
                />
              </div>

              <div className="text-right">
                <h2 className="text-xl font-bold text-white">
                  {isEditing
                    ? "تعديل الدفعة"
                    : "دفعة جديدة"}
                </h2>

                <p className="mt-1 text-sm text-white/75">
                  دفعة الحساب
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
              aria-label="إغلاق"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* =================================================
            FORM
        ================================================= */}

        <form
          onSubmit={handleSubmit}
          className="max-h-[78vh] overflow-y-auto"
        >
          <div className="space-y-6 px-6 py-6">

            {/* =================================================
                PAYMENT PEOPLE
            ================================================= */}

            <section>

              <div className="mb-4 flex items-center gap-3">

                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: `${BLUE}12`,
                    color: BLUE,
                  }}
                >
                  <UserRound size={18} />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    معلومات الدفعة
                  </h3>

                  <p className="text-xs text-slate-400">
                    معلومات الدافع والمستلم
                  </p>
                </div>

              </div>

              <div className="grid gap-4 md:grid-cols-2">

                {/* PAID BY */}

                <div>
                  <label className={labelClass}>
                    الدافع
                  </label>

                  <input
                    type="text"
                    value={paidBy}
                    onChange={(e) =>
                      setPaidBy(e.target.value)
                    }
                    placeholder="اسم الدافع"
                    className={inputClass}
                  />
                </div>

                {/* RECEIVED BY */}

                <div>
                  <label className={labelClass}>
                    المستلم
                  </label>

                  <input
                    type="text"
                    value={receivedBy}
                    onChange={(e) =>
                      setReceivedBy(e.target.value)
                    }
                    placeholder="اسم الشخص الذي استلم الدفعة"
                    className={inputClass}
                  />
                </div>

              </div>
            </section>

            {/* =================================================
                METHOD
            ================================================= */}

            <section>

              <div className="mb-4 flex items-center gap-3">

                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: `${ORANGE}15`,
                    color: ORANGE,
                  }}
                >
                  <CreditCard size={18} />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    طريقة الدفع
                  </h3>

                  <p className="text-xs text-slate-400">
                    اختر طريقة الدفع المستخدمة
                  </p>
                </div>

              </div>

              <select
                value={method}
                onChange={(e) =>
                  handleMethodChange(
                    e.target.value,
                  )
                }
                className={inputClass}
              >
                <option value="">
                  اختر طريقة الدفع
                </option>

                {METHODS.map((item) => (
                  <option
                    key={item.value}
                    value={item.value}
                  >
                    {item.label}
                  </option>
                ))}
              </select>

            </section>

            {method && (
              <>

                {/* =================================================
                    AMOUNT
                ================================================= */}

                <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">

                  <div className="mb-4 flex items-center justify-between">

                    <span
                      dir="ltr"
                      className="rounded-full bg-[#d17146]/10 px-3 py-1 text-xs font-bold text-[#d17146]"
                    >
                      DH
                    </span>

                    <div className="flex items-center gap-3">

                      <div>
                        <h3 className="text-sm font-bold text-slate-800">
                          مبلغ الدفعة
                        </h3>

                        <p className="text-xs text-slate-400">
                          المبلغ المراد تسجيله
                        </p>
                      </div>

                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm"
                        style={{
                          backgroundColor: ORANGE,
                        }}
                      >
                        <Banknote size={20} />
                      </div>

                    </div>

                  </div>

                  <div className="grid gap-4 md:grid-cols-2">

                    {/* AMOUNT */}

                    <div>
                      <label className={labelClass}>
                        المبلغ (درهم)
                      </label>

                      <div className="relative">

                        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                          DH
                        </span>

                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={amount}
                          onChange={(e) =>
                            setAmount(
                              e.target.value,
                            )
                          }
                          placeholder="0.00"
                          className={`${inputClass} pl-16 text-lg font-bold`}
                        />

                      </div>
                    </div>

                    {/* DATE */}

                    <div>
                      <label className={labelClass}>
                        تاريخ الدفع
                      </label>

                      <div className="relative">

                        <CalendarDays
                          size={18}
                          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                          type="date"
                          value={paymentDate}
                          onChange={(e) =>
                            setPaymentDate(
                              e.target.value,
                            )
                          }
                          className={`${inputClass} pr-11`}
                        />

                      </div>
                    </div>

                  </div>

                  {/* AMOUNT WORDS */}

                  <div className="mt-4">

                    <label className={labelClass}>
                      المبلغ بالحروف
                    </label>

                    <textarea
                      value={amountInWords}
                      onChange={(e) =>
                        setAmountInWords(
                          e.target.value,
                        )
                      }
                      rows={2}
                      className={`${inputClass} resize-none`}
                      placeholder="المبلغ بالحروف"
                    />

                    <p className="mt-1.5 text-xs text-slate-400">
                      يتم توليده تلقائيًا ويمكنك تعديله.
                    </p>

                  </div>

                </section>

                {/* =================================================
                    BANK DETAILS
                ================================================= */}

                {(method === "cheque" ||
                  method === "virement" ||
                  method === "versement") && (
                    <section>

                      <div className="mb-4 flex items-center gap-3">

                        <div
                          className="flex h-9 w-9 items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: `${BLUE}12`,
                            color: BLUE,
                          }}
                        >
                          <Landmark size={18} />
                        </div>

                        <div>
                          <h3 className="text-sm font-bold text-slate-800">
                            المعلومات البنكية
                          </h3>

                          <p className="text-xs text-slate-400">
                            المعلومات المرتبطة بالعملية
                          </p>
                        </div>

                      </div>

                      <div className="grid gap-4 md:grid-cols-2">

                        {/* BANK */}

                        <div>
                          <label className={labelClass}>
                            البنك
                          </label>

                          <select
                            value={bank}
                            onChange={(e) =>
                              setBank(
                                e.target.value,
                              )
                            }
                            className={inputClass}
                          >
                            <option value="">
                              اختر البنك
                            </option>

                            {BANKS.map(
                              (bankName) => (
                                <option
                                  key={bankName}
                                  value={bankName}
                                >
                                  {bankName}
                                </option>
                              ),
                            )}
                          </select>
                        </div>

                        {/* CHEQUE */}

                        {method === "cheque" && (
                          <div>

                            <label className={labelClass}>
                              رقم الشيك
                            </label>

                            <div className="relative">

                              <FileText
                                size={18}
                                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                              />

                              <input
                                type="text"
                                value={
                                  chequeNumber
                                }
                                onChange={(e) =>
                                  setChequeNumber(
                                    e.target
                                      .value,
                                  )
                                }
                                placeholder="رقم الشيك"
                                className={`${inputClass} pr-11`}
                              />

                            </div>
                          </div>
                        )}

                        {/* REFERENCE */}

                        {(method ===
                          "virement" ||
                          method ===
                          "versement") && (
                            <div>

                              <label className={labelClass}>
                                المرجع / رقم العملية
                              </label>

                              <div className="relative">

                                <ReceiptText
                                  size={18}
                                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                                />

                                <input
                                  type="text"
                                  value={
                                    reference
                                  }
                                  onChange={(e) =>
                                    setReference(
                                      e.target
                                        .value,
                                    )
                                  }
                                  placeholder="مرجع العملية"
                                  className={`${inputClass} pr-11`}
                                />

                              </div>
                            </div>
                          )}

                      </div>
                    </section>
                  )}

                {/* =================================================
                    NOTE
                ================================================= */}

                <section>

                  <div className="mb-3 flex items-center gap-3">

                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500"
                    >
                      <FileText size={18} />
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-slate-800">
                        ملاحظة
                      </h3>

                      <p className="text-xs text-slate-400">
                        معلومات إضافية اختيارية
                      </p>
                    </div>

                  </div>

                  <textarea
                    value={note}
                    onChange={(e) =>
                      setNote(e.target.value)
                    }
                    rows={3}
                    placeholder="أضف ملاحظة..."
                    className={`${inputClass} resize-none`}
                  />

                </section>

              </>
            )}

            {/* =================================================
                ERROR
            ================================================= */}

            {error && (
              <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">

                <X
                  size={18}
                  className="mt-0.5 shrink-0"
                />

                <span>{error}</span>

              </div>
            )}

          </div>

          {/* =================================================
              FOOTER
          ================================================= */}

          <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-6 py-4">

            <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
              <Wallet size={15} />

              <span>
                {isEditing
                  ? "تعديل بيانات الدفعة"
                  : "تسجيل دفعة جديدة"}
              </span>
            </div>

            <div className="mr-auto flex gap-3">

              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                إلغاء
              </button>

              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
                style={{
                  backgroundColor: BLUE,
                }}
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    جارٍ الحفظ...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={17} />

                    {isEditing
                      ? "حفظ التعديلات"
                      : "حفظ الدفعة"}
                  </>
                )}
              </button>

            </div>
          </div>
        </form>
      </div>
    </div>
  );
}