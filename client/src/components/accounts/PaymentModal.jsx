import { useEffect, useState } from "react";
import api from "../../api";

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
    label: "Espèce",
  },
  {
    value: "cheque",
    label: "Chèque",
  },
  {
    value: "virement",
    label: "Virement",
  },
  {
    value: "versement",
    label: "Versement",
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

    let result = hundreds === 1 ? "cent" : `${units[hundreds]} cent`;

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

      let result = thousands === 1 ? "mille" : `${convert(thousands)} mille`;

      if (rest > 0) {
        result += ` ${underThousand(rest)}`;
      }

      return result;
    }

    if (n < 1000000000) {
      const millions = Math.floor(n / 1000000);
      const rest = n % 1000000;

      let result =
        millions === 1 ? "un million" : `${convert(millions)} millions`;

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
    ? `${customer.frFirstName || customer.arFirstName || ""} ${
        customer.frLastName || customer.arLastName || ""
      }`.trim()
    : "";

  // =====================================================
  // STATE
  // =====================================================

  const [paidBy, setPaidBy] = useState(payment?.paidBy || customerName || "");

  const [receivedBy, setReceivedBy] = useState(payment?.receivedBy || "");

  const [method, setMethod] = useState(payment?.method || "");

  const [amount, setAmount] = useState(payment?.amount ?? "");

  const [amountInWords, setAmountInWords] = useState(
    payment?.amountInWords || "",
  );

  const [paymentDate, setPaymentDate] = useState(
    payment?.paymentDate
      ? new Date(payment.paymentDate).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0],
  );

  const [bank, setBank] = useState(payment?.bank || "");

  const [reference, setReference] = useState(payment?.reference || "");

  const [chequeNumber, setChequeNumber] = useState(payment?.chequeNumber || "");

  const [note, setNote] = useState(payment?.note || "");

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
      setError("Veuillez saisir le nom du payeur.");
      return;
    }

    if (!receivedBy.trim()) {
      setError("Veuillez saisir le nom de la personne qui a reçu le paiement.");
      return;
    }

    if (!method) {
      setError("Veuillez sélectionner le mode de paiement.");
      return;
    }

    if (!amount || Number(amount) <= 0) {
      setError("Veuillez saisir un montant valide.");
      return;
    }

    if (
      method === "cheque" ||
      method === "virement" ||
      method === "versement"
    ) {
      if (!bank) {
        setError("Veuillez sélectionner une banque.");
        return;
      }
    }

    if (method === "cheque" && !chequeNumber.trim()) {
      setError("Veuillez saisir le numéro du chèque.");
      return;
    }

    if (
      (method === "virement" || method === "versement") &&
      !reference.trim()
    ) {
      setError("Veuillez saisir la référence de l'opération.");
      return;
    }

    if (!amountInWords.trim()) {
      setError("Le montant en lettres est obligatoire.");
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
          method === "cheque" || method === "virement" || method === "versement"
            ? bank
            : null,

        reference:
          method === "virement" || method === "versement"
            ? reference.trim()
            : "",

        chequeNumber: method === "cheque" ? chequeNumber.trim() : null,

        note: note.trim(),
      };

      let response;

      if (isEditing) {
        response = await api.put(`/payments/${payment._id}`, data);
      } else {
        response = await api.post("/payments", data);
      }

      onSaved(response.data);
    } catch (err) {
      console.error("PAYMENT SAVE ERROR:", err);

      setError(err.response?.data?.message || "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-xl">
        {/* =================================================
            HEADER
        ================================================= */}

        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {isEditing ? "Modifier le paiement" : "Nouveau paiement"}
            </h2>

            <p className="mt-1 text-sm text-gray-500">Paiement du compte</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-xl text-gray-400 hover:text-gray-700"
          >
            ×
          </button>
        </div>

        {/* =================================================
            FORM
        ================================================= */}

        <form
          onSubmit={handleSubmit}
          className="max-h-[80vh] overflow-y-auto px-6 py-5"
        >
          {/* =================================================
              PAID BY
          ================================================= */}

          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Payé par
            </label>

            <input
              type="text"
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              placeholder="Nom du payeur"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-blue-500"
            />
          </div>

          {/* =================================================
              RECEIVED BY
          ================================================= */}

          <div className="mb-5">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Reçu par
            </label>

            <input
              type="text"
              value={receivedBy}
              onChange={(e) => setReceivedBy(e.target.value)}
              placeholder="Nom de la personne qui a reçu le paiement"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-blue-500"
            />
          </div>

          {/* =================================================
              METHOD
          ================================================= */}

          <div className="mb-5">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Mode de paiement
            </label>

            <select
              value={method}
              onChange={(e) => handleMethodChange(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-blue-500"
            >
              <option value="">Sélectionner un mode</option>

              {METHODS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          {method && (
            <>
              {/* =================================================
                  AMOUNT
              ================================================= */}

              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Montant (DH)
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-blue-500"
                />
              </div>

              {/* =================================================
                  AMOUNT IN WORDS
              ================================================= */}

              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Montant en lettres
                </label>

                <textarea
                  value={amountInWords}
                  onChange={(e) => setAmountInWords(e.target.value)}
                  rows={2}
                  className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-blue-500"
                />

                <p className="mt-1 text-xs text-gray-400">
                  Généré automatiquement, mais vous pouvez le modifier.
                </p>
              </div>

              {/* =================================================
                  BANK
              ================================================= */}

              {(method === "cheque" ||
                method === "virement" ||
                method === "versement") && (
                <div className="mb-4">
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Banque
                  </label>

                  <select
                    value={bank}
                    onChange={(e) => setBank(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                  >
                    <option value="">Sélectionner une banque</option>

                    {BANKS.map((bankName) => (
                      <option key={bankName} value={bankName}>
                        {bankName}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* =================================================
                  CHEQUE
              ================================================= */}

              {method === "cheque" && (
                <div className="mb-4">
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    N° du chèque
                  </label>

                  <input
                    type="text"
                    value={chequeNumber}
                    onChange={(e) => setChequeNumber(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                  />
                </div>
              )}

              {/* =================================================
                  REFERENCE
              ================================================= */}

              {(method === "virement" || method === "versement") && (
                <div className="mb-4">
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Référence / N° opération
                  </label>

                  <input
                    type="text"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                  />
                </div>
              )}

              {/* =================================================
                  PAYMENT DATE
              ================================================= */}

              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Date du paiement
                </label>

                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                />
              </div>

              {/* =================================================
                  NOTE
              ================================================= */}

              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Note
                </label>

                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5"
                />
              </div>

              {/* =================================================
                  RECEIPT
              ================================================= */}

              {!isEditing && (
                <div className="mb-5 rounded-lg bg-gray-50 p-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Reçu</span>

                    <span className="font-medium">Généré automatiquement</span>
                  </div>

                  <div className="mt-2 flex justify-between text-sm">
                    <span className="text-gray-500">Date du reçu</span>

                    <span className="font-medium">Aujourd'hui</span>
                  </div>
                </div>
              )}
            </>
          )}

          {/* =================================================
              ERROR
          ================================================= */}

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* =================================================
              ACTIONS
          ================================================= */}

          <div className="flex justify-end gap-3 border-t pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm"
            >
              Annuler
            </button>

            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-60"
            >
              {loading
                ? "Enregistrement..."
                : isEditing
                  ? "Enregistrer"
                  : "Enregistrer le paiement"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
