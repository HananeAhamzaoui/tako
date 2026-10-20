
const path = require("path");

const { PDFDocument } = require("pdf-lib");

const Customer = require("../models/Customer");
const Ticket = require("../models/Ticket");
const Trip = require("../models/Trip");

const { uploadPdfBuffer } = require("../utils/cloudinaryFiles");

const {
  getTripCloudinaryFolder,
} = require("../utils/tripCloudinaryFolders");

// =====================================================
// HELPERS
// =====================================================

// -----------------------------------------------------
// UNIQUE CODE
// -----------------------------------------------------

const getUniqueCode = () => {
  return `${Date.now()}-${Math.floor(Math.random() * 100000)}`;
};

// -----------------------------------------------------
// CLEAN FILE NAME
// -----------------------------------------------------

const cleanFileName = (name) => {
  return String(name || "tickets")
    .trim()
    .replace(/[<>:"/\\|?*]/g, "")
    .replace(/\s+/g, "_");
};

// -----------------------------------------------------
// CLEAN NAME FOR COMPARISON
// -----------------------------------------------------

const normalizeName = (name) => {
  return String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

// -----------------------------------------------------
// COMPACT NAME
// -----------------------------------------------------

const compactName = (name) => {
  return normalizeName(name).replace(/\s/g, "");
};

// -----------------------------------------------------
// STRING SIMILARITY
// -----------------------------------------------------

const stringSimilarity = (a, b) => {
  a = String(a || "");
  b = String(b || "");

  if (!a && !b) return 1;
  if (!a || !b) return 0;

  if (a === b) return 1;

  const matrix = Array.from(
    { length: a.length + 1 },
    () => Array(b.length + 1).fill(0),
  );

  for (let i = 0; i <= a.length; i++) {
    matrix[i][0] = i;
  }

  for (let j = 0; j <= b.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;

      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost,
      );
    }
  }

  const distance = matrix[a.length][b.length];

  return 1 - distance / Math.max(a.length, b.length);
};

// =====================================================
// NAME MATCHING
// =====================================================

const calculateNameScore = (ticketName, customerName) => {
  const ticket = normalizeName(ticketName);
  const customer = normalizeName(customerName);

  if (!ticket || !customer) {
    return {
      score: 0,
      exact: false,
      strong: false,
    };
  }

  // EXACT FULL NAME

  if (ticket === customer) {
    return {
      score: 1,
      exact: true,
      strong: true,
    };
  }

  // SPLIT INTO WORDS; ORDER DOES NOT MATTER

  const ticketWords = ticket.split(/\s+/).filter(Boolean);
  const customerWords = customer.split(/\s+/).filter(Boolean);

  if (ticketWords.length !== customerWords.length) {
    return {
      score: 0,
      exact: false,
      strong: false,
    };
  }

  // FIND BEST WORD MATCHES

  const usedCustomerIndexes = new Set();
  const matches = [];

  for (const ticketWord of ticketWords) {
    let bestScore = 0;
    let bestIndex = -1;

    for (let i = 0; i < customerWords.length; i++) {
      if (usedCustomerIndexes.has(i)) {
        continue;
      }

      const customerWord = customerWords[i];

      if (ticketWord === customerWord) {
        bestScore = 1;
        bestIndex = i;
        break;
      }

      const ticketCompact = ticketWord.replace(
        /[^A-Z0-9]/g,
        "",
      );

      const customerCompact = customerWord.replace(
        /[^A-Z0-9]/g,
        "",
      );

      const similarity = stringSimilarity(
        ticketCompact,
        customerCompact,
      );

      if (similarity > bestScore) {
        bestScore = similarity;
        bestIndex = i;
      }
    }

    if (bestIndex !== -1) {
      usedCustomerIndexes.add(bestIndex);

      matches.push({
        ticketWord,
        customerWord: customerWords[bestIndex],
        score: bestScore,
      });
    }
  }

  // ALL WORDS MUST HAVE A MATCH

  if (matches.length !== ticketWords.length) {
    return {
      score: 0,
      exact: false,
      strong: false,
    };
  }

  // EVERY WORD MUST BE REASONABLY SIMILAR

  const weakMatch = matches.find((match) => {
    const a = match.ticketWord;
    const b = match.customerWord;

    if (a.length <= 4 || b.length <= 4) {
      return match.score < 0.8;
    }

    return match.score < 0.72;
  });

  if (weakMatch) {
    return {
      score: weakMatch.score,
      exact: false,
      strong: false,
    };
  }

  // FINAL SCORE

  const score =
    matches.reduce(
      (sum, match) => sum + match.score,
      0,
    ) / matches.length;

  return {
    score,
    exact: false,
    strong: score >= 0.86,
  };
};

// =====================================================
// FIND BEST CUSTOMER
// =====================================================

const findBestCustomer = (
  ticketName,
  customers,
  alreadyMatchedCustomerIds,
) => {
  const candidates = [];

  for (const customer of customers) {
    const customerId = String(customer._id);

    if (alreadyMatchedCustomerIds.has(customerId)) {
      continue;
    }

    const customerName = getCustomerName(customer);

    if (!customerName) {
      continue;
    }

    const result = calculateNameScore(
      ticketName,
      customerName,
    );

    candidates.push({
      customer,
      customerName,
      score: result.score,
      exact: result.exact,
      strong: result.strong,
    });
  }

  candidates.sort((a, b) => b.score - a.score);

  if (!candidates.length) {
    return {
      status: "unmatched",
      customer: null,
      score: 0,
      candidates: [],
    };
  }

  const best = candidates[0];
  const second = candidates[1];

  // EXACT MATCH

  if (best.exact) {
    return {
      status: "matched",
      customer: best.customer,
      score: best.score,
      customerName: best.customerName,
      candidates: candidates.slice(0, 3),
    };
  }

  // NOT GOOD ENOUGH

  if (best.score < 0.86) {
    return {
      status: "unmatched",
      customer: null,
      score: best.score,
      customerName: null,
      candidates: candidates.slice(0, 3),
    };
  }

  // AMBIGUOUS

  if (second && best.score - second.score < 0.04) {
    return {
      status: "ambiguous",
      customer: null,
      score: best.score,
      customerName: null,
      candidates: candidates.slice(0, 3),
    };
  }

  return {
    status: "matched",
    customer: best.customer,
    score: best.score,
    customerName: best.customerName,
    candidates: candidates.slice(0, 3),
  };
};

// =====================================================
// CUSTOMER NAME
// =====================================================

const getCustomerName = (customer) => {
  const first =
    customer.frFirstName ||
    customer.arFirstName ||
    "";

  const last =
    customer.frLastName ||
    customer.arLastName ||
    "";

  return `${first} ${last}`.trim();
};

// =====================================================
// EXTRACT PASSENGER NAME
// =====================================================

const extractPassengerName = (text) => {
  if (!text) {
    return null;
  }

  const normalizedText = String(text)
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ");

  // YOUR FLYNAS FORMAT

  const boardingIndex = normalizedText.search(/Boarding/i);

  if (boardingIndex !== -1) {
    const afterBoarding = normalizedText.slice(boardingIndex);

    const match = afterBoarding.match(
      /(?:mr|ms)\s+([\s\S]*?)\s+[A-Z]{2}\d{3,4}\b/i,
    );

    if (match) {
      const name = match[1]
        .replace(/\s+/g, " ")
        .trim();

      if (name) {
        return name;
      }
    }
  }

  // FALLBACK

  const fallback = normalizedText.match(
    /\b(?:mr|ms)\s+([A-Z][A-Z\s-]{2,})\s+[A-Z]{2}\d{3,4}\b/i,
  );

  if (fallback) {
    return fallback[1]
      .replace(/\s+/g, " ")
      .trim();
  }

  return null;
};

// =====================================================
// EXTRACT TEXT FROM ONE PAGE
// =====================================================

const extractPageText = async (page) => {
  const content = await page.getTextContent();

  return content.items
    .map((item) => item.str)
    .join(" ");
};

// =====================================================
// LOAD PDF.JS
// =====================================================

const getPdfJs = async () => {
  return await import("pdfjs-dist/legacy/build/pdf.mjs");
};

// =====================================================
// CREATE SINGLE PAGE PDF
// =====================================================

const createSinglePagePdf = async (
  sourcePdf,
  pageIndex,
) => {
  const newPdf = await PDFDocument.create();

  const [page] = await newPdf.copyPages(
    sourcePdf,
    [pageIndex],
  );

  newPdf.addPage(page);

  return await newPdf.save();
};

// =====================================================
// MAIN CONTROLLER
// =====================================================

const splitTickets = async (req, res) => {
  let pdf = null;

  try {
    // -------------------------------------------------
    // VALIDATION
    // -------------------------------------------------

    if (
      !req.file ||
      !req.file.buffer ||
      !Buffer.isBuffer(req.file.buffer)
    ) {
      return res.status(400).json({
        message: "Full tickets PDF is required",
      });
    }

    const { tripId } = req.body;

    if (!tripId) {
      return res.status(400).json({
        message: "tripId is required",
      });
    }

    // -------------------------------------------------
    // CHECK TRIP
    // -------------------------------------------------

    const trip = await Trip.findById(tripId);

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // -------------------------------------------------
    // GET CUSTOMERS OF THIS TRIP
    // -------------------------------------------------

    const customers = await Customer.find({
      tripId,
    }).lean();

    // -------------------------------------------------
    // READ SOURCE PDF DIRECTLY FROM MEMORY
    // -------------------------------------------------

    const pdfBytes = req.file.buffer;

    const sourcePdf = await PDFDocument.load(pdfBytes);

    // -------------------------------------------------
    // PDF.JS
    // -------------------------------------------------

    const pdfjs = await getPdfJs();

    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(pdfBytes),
    });

    pdf = await loadingTask.promise;

    const totalPages = pdf.numPages;

    // -------------------------------------------------
    // ORIGINAL PDF NAME
    // -------------------------------------------------

    const originalBaseName = cleanFileName(
      path.basename(
        req.file.originalname,
        path.extname(req.file.originalname),
      ),
    );

    // -------------------------------------------------
    // CLOUDINARY FOLDER
    // -------------------------------------------------

    const ticketsFolder = getTripCloudinaryFolder(
      trip,
      "tickets",
    );

    const fullPdfPublicId =
      `full_${originalBaseName}_${getUniqueCode()}`;

    const fullPdfCloudinaryResult = await uploadPdfBuffer(
      pdfBytes,
      {
        folder: ticketsFolder,
        publicId: fullPdfPublicId,
      },
    );

    const fullPdfUrl =
      fullPdfCloudinaryResult.secure_url;

    // -------------------------------------------------
    // RESULTS
    // -------------------------------------------------

    const matched = [];
    const unmatched = [];
    const ambiguous = [];
    const errors = [];

    const alreadyMatchedCustomerIds = new Set();

    // -------------------------------------------------
    // PROCESS EACH PAGE
    // -------------------------------------------------

    for (
      let pageNumber = 1;
      pageNumber <= totalPages;
      pageNumber++
    ) {
      try {
        const page = await pdf.getPage(pageNumber);

        const text = await extractPageText(page);

        const passengerName =
          extractPassengerName(text);

        // ---------------------------------------------
        // NAME NOT FOUND
        // ---------------------------------------------

        if (!passengerName) {
          unmatched.push({
            page: pageNumber,
            extractedName: null,
            reason:
              "Passenger name could not be extracted",
          });

          continue;
        }

        // ---------------------------------------------
        // FIND CUSTOMER
        // ---------------------------------------------

        const result = findBestCustomer(
          passengerName,
          customers,
          alreadyMatchedCustomerIds,
        );

        // ---------------------------------------------
        // AMBIGUOUS
        // ---------------------------------------------

        if (result.status === "ambiguous") {
          ambiguous.push({
            page: pageNumber,
            extractedName: passengerName,
            confidence: Number(
              result.score.toFixed(4),
            ),
            candidates: result.candidates.map(
              (candidate) => ({
                customerId: candidate.customer._id,
                name: candidate.customerName,
                confidence: Number(
                  candidate.score.toFixed(4),
                ),
              }),
            ),
          });

          continue;
        }

        // ---------------------------------------------
        // UNMATCHED
        // ---------------------------------------------

        if (
          result.status !== "matched" ||
          !result.customer
        ) {
          unmatched.push({
            page: pageNumber,
            extractedName: passengerName,
            confidence: Number(
              result.score.toFixed(4),
            ),
            candidates: result.candidates.map(
              (candidate) => ({
                customerId: candidate.customer._id,
                name: candidate.customerName,
                confidence: Number(
                  candidate.score.toFixed(4),
                ),
              }),
            ),
          });

          continue;
        }

        const customer = result.customer;

        // ---------------------------------------------
        // SPLIT PAGE
        // ---------------------------------------------

        const pagePdf = await createSinglePagePdf(
          sourcePdf,
          pageNumber - 1,
        );

        const uniqueCode = getUniqueCode();

        const outputFileName =
          `${originalBaseName}_${uniqueCode}`;

        // ---------------------------------------------
        // UPLOAD MATCHED PAGE TO CLOUDINARY
        // ---------------------------------------------

        const pageCloudinaryResult =
          await uploadPdfBuffer(
            Buffer.from(pagePdf),
            {
              folder: ticketsFolder,
              publicId: outputFileName,
            },
          );

        // Store the Cloudinary URL in the existing
        // Ticket.image field. No model changes needed.

        const imagePath =
          pageCloudinaryResult.secure_url;

        // ---------------------------------------------
        // FIND EXISTING TICKET
        // ---------------------------------------------

        let ticket = await Ticket.findOne({
          customerId: customer._id,
          tripId,
        });

        if (ticket) {
          ticket.image = imagePath;
          ticket.status = "approved";

          await ticket.save();
        } else {
          // CREATE TICKET IF NONE EXISTS

          ticket = await Ticket.create({
            customerId: customer._id,
            tripId,
            image: imagePath,
            status: "approved",
          });
        }

        // ---------------------------------------------
        // MARK CUSTOMER AS USED
        // ---------------------------------------------

        alreadyMatchedCustomerIds.add(
          String(customer._id),
        );

        // ---------------------------------------------
        // RESULT
        // ---------------------------------------------

        matched.push({
          page: pageNumber,
          extractedName: passengerName,
          customerId: customer._id,
          customerName: result.customerName,
          confidence: Number(
            result.score.toFixed(4),
          ),
          ticketId: ticket._id,
          file: imagePath,
        });
      } catch (pageError) {
        console.error(
          `TICKET PAGE ${pageNumber} ERROR:`,
          pageError,
        );

        errors.push({
          page: pageNumber,
          message: pageError.message,
        });
      }
    }

    return res.status(200).json({
      message: "Tickets PDF processed successfully",

      tripId,

      tripName: trip.name,

      fullPdf: fullPdfUrl,

      totalPages,

      matchedCount: matched.length,

      unmatchedCount: unmatched.length,

      ambiguousCount: ambiguous.length,

      errorCount: errors.length,

      matched,

      unmatched,

      ambiguous,

      errors,
    });
  } catch (error) {
    console.error("SPLIT TICKETS ERROR:", error);

    return res.status(500).json({
      message: "Failed to split tickets",
      error: error.message,
    });
  } finally {
    // Release PDF.js resources when processing finishes.
    if (pdf) {
      try {
        await pdf.destroy();
      } catch (cleanupError) {
        console.error(
          "PDF CLEANUP ERROR:",
          cleanupError,
        );
      }
    }
  }
};

module.exports = {
  splitTickets,
};
