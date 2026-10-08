const Customer = require("../../models/Customer");
const Account = require("../../models/Account");
const Payment = require("../../models/Payment");
const Passport = require("../../models/Passport");
const Visa = require("../../models/Visa");
const Ticket = require("../../models/Ticket");

const {
  getCustomerName,
  recalculateAccountPrices,
} = require("./customerHelpers");

const {
  auditCustomerDeleted,
  auditPassportDeleted,
  auditVisaDeleted,
  auditTicketDeleted,
  auditAccountDeleted,
  auditAccountResponsibleChanged,
} = require("./customerAudit");

// =====================================================
// DELETE CUSTOMER
// =====================================================

exports.deleteCustomer = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message: "Authenticated user not found",
      });
    }

    const customer = await Customer.findById(
      req.params.id,
    );

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    const accountId = customer.accountId;

    const customerName = getCustomerName(customer);

    // =====================================================
    // GET ACCOUNT RESPONSIBLE CUSTOMER BEFORE DELETE
    // =====================================================

    let accountResponsibleCustomerName = null;

    if (accountId) {
      const account =
        await Account.findById(accountId).populate(
          "responsibleCustomerId",
        );

      if (account?.responsibleCustomerId) {
        accountResponsibleCustomerName =
          getCustomerName(
            account.responsibleCustomerId,
          );
      }
    }

    // =====================================================
    // GET DOCUMENTS BEFORE DELETE
    // =====================================================

    const passportDocs =
      await Passport.find({
        customerId: customer._id,
      });

    const visaDocs =
      await Visa.find({
        customerId: customer._id,
      });

    const ticketDocs =
      await Ticket.find({
        customerId: customer._id,
      });

    // =====================================================
    // DELETE DOCUMENTS
    // =====================================================

    await Passport.deleteMany({
      customerId: customer._id,
    });

    await Visa.deleteMany({
      customerId: customer._id,
    });

    await Ticket.deleteMany({
      customerId: customer._id,
    });

    // =====================================================
    // DELETE CUSTOMER
    // =====================================================

    await Customer.findByIdAndDelete(
      customer._id,
    );

    // =====================================================
    // ACCOUNT CLEANUP
    // =====================================================

    let deletedAccount = null;

    if (accountId) {
      const remaining =
        await Customer.countDocuments({
          accountId,
        });

      // =====================================================
      // DELETE EMPTY ACCOUNT
      // =====================================================

      if (remaining === 0) {
        const paymentCount =
          await Payment.countDocuments({
            accountId,
          });

        if (paymentCount === 0) {
          deletedAccount =
            await Account.findByIdAndDelete(
              accountId,
            );
        }
      }

      // =====================================================
      // UPDATE ACCOUNT
      // =====================================================

      else {
        const account =
          await Account.findById(
            accountId,
          );

        if (
          account &&
          String(
            account.responsibleCustomerId,
          ) === String(customer._id)
        ) {
          const newResponsibleCustomer =
            await Customer.findOne({
              accountId,
            }).sort({
              createdAt: 1,
            });

          const oldResponsibleCustomerId =
            account.responsibleCustomerId;

          account.responsibleCustomerId =
            newResponsibleCustomer
              ? newResponsibleCustomer._id
              : null;

          await account.save();

          // =====================================================
          // AUDIT - RESPONSIBLE CUSTOMER CHANGED
          // =====================================================

          await auditAccountResponsibleChanged({
            oldAccount: {
              ...account.toObject(),
              responsibleCustomerId:
                oldResponsibleCustomerId,
            },

            newAccount: account,

            oldResponsibleCustomerName:
              customerName || null,

            newResponsibleCustomerName:
              newResponsibleCustomer
                ? getCustomerName(
                  newResponsibleCustomer,
                )
                : null,

            userId: req.user.id,

            description:
              newResponsibleCustomer
                ? `تم حذف المعتمر المسؤول ${customerName} من الحساب، وتم تعيين المعتمر ${getCustomerName(
                  newResponsibleCustomer,
                )} كمسؤول جديد عن الحساب.`
                : `تم حذف المعتمر المسؤول ${customerName} من الحساب، ولم يعد للحساب عميل مسؤول.`,
          });
        }

        await recalculateAccountPrices(
          accountId,
        );
      }
    }

    // =====================================================
    // AUDIT - PASSPORT DELETE
    // =====================================================

    for (const passport of passportDocs) {
      await auditPassportDeleted({
        passport,

        userId: req.user.id,

        description:
          `تم حذف بيانات جواز سفر المعتمر ${customerName}.`,
      });
    }

    // =====================================================
    // AUDIT - VISA DELETE
    // =====================================================

    for (const visa of visaDocs) {
      await auditVisaDeleted({
        visa,

        userId: req.user.id,

        description:
          `تم حذف طلب تأشيرة المعتمر ${customerName}.`,
      });
    }

    // =====================================================
    // AUDIT - TICKET DELETE
    // =====================================================

    for (const ticket of ticketDocs) {
      await auditTicketDeleted({
        ticket,

        userId: req.user.id,

        description:
          `تم حذف طلب تذكرة المعتمر ${customerName}.`,
      });
    }

    // =====================================================
    // AUDIT - CUSTOMER DELETE
    // =====================================================

    await auditCustomerDeleted({
      customer,

      userId: req.user.id,

      description: accountId
        ? accountResponsibleCustomerName
          ? `تم حذف المعتمر ${customerName} من الحساب المسؤول عنه المعتمر ${accountResponsibleCustomerName}.`
          : `تم حذف المعتمر ${customerName} من الحساب الذي لم يعد له معتمر مسؤول.`
        : `تم حذف المعتمر ${customerName}.`,
    });

    // =====================================================
    // AUDIT - ACCOUNT DELETE
    // =====================================================

    if (deletedAccount) {
      await auditAccountDeleted({
        account: deletedAccount,

        userId: req.user.id,

        description:
          accountResponsibleCustomerName
            ? `تم حذف الحساب المسؤول عنه المعتمر ${accountResponsibleCustomerName} لأنه لم يعد يحتوي على أي عملاء ولم تكن عليه دفعات مالية.`
            : `تم حذف الحساب لأنه لم يعد يحتوي على أي عملاء ولم تكن عليه دفعات مالية.`,
      });
    }

    // =====================================================
    // RESPONSE
    // =====================================================

    return res.json({
      message: "Customer deleted",
    });
  } catch (error) {
    console.error(
      "DELETE CUSTOMER ERROR:",
      error,
    );

    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE MANY CUSTOMERS
// =====================================================

exports.deleteCustomersMany = async (
  req,
  res,
) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message:
          "Authenticated user not found",
      });
    }

    const { customerIds } = req.body;

    // =====================================================
    // VALIDATION
    // =====================================================

    if (
      !Array.isArray(customerIds) ||
      customerIds.length === 0
    ) {
      return res.status(400).json({
        message:
          "يجب اختيار عميل واحد على الأقل للحذف.",
      });
    }

    // =====================================================
    // REMOVE DUPLICATES
    // =====================================================

    const uniqueCustomerIds = [
      ...new Set(
        customerIds
          .filter(Boolean)
          .map((id) => String(id)),
      ),
    ];

    if (uniqueCustomerIds.length === 0) {
      return res.status(400).json({
        message:
          "لم يتم اختيار أي عميل صالح للحذف.",
      });
    }

    // =====================================================
    // LOAD CUSTOMERS
    // =====================================================

    const customers =
      await Customer.find({
        _id: {
          $in: uniqueCustomerIds,
        },
      }).populate({
        path: "tripId",
        select: "_id name",
      });

    if (customers.length === 0) {
      return res.status(404).json({
        message:
          "لم يتم العثور على العملاء المحددين.",
      });
    }

    // =====================================================
    // GET TRIP
    // =====================================================

    const firstTrip =
      customers[0]?.tripId || null;

    const tripName =
      firstTrip?.name ||
      "غير محددة";

    const tripId =
      firstTrip?._id || null;

    // =====================================================
    // PREPARE OLD DATA
    // =====================================================
    //
    // IMPORTANT:
    // We prepare this BEFORE deleting anything.
    //
    // The audit will contain the full Arabic names
    // of every deleted customer.
    //
    // =====================================================

    const deletedCustomersOldData =
      customers.map((customer) => ({
        _id: customer._id,

        name: getCustomerName(
          customer,
        ),

        arFirstName:
          customer.arFirstName || "",

        arLastName:
          customer.arLastName || "",

        frFirstName:
          customer.frFirstName || "",

        frLastName:
          customer.frLastName || "",

        tripId:
          customer.tripId?._id ||
          customer.tripId ||
          null,

        accountId:
          customer.accountId || null,

        sourceId:
          customer.sourceId || null,

        programId:
          customer.programId || null,

        roomId:
          customer.roomId || null,

        visaRequired:
          customer.visaRequired,

        ticketRequired:
          customer.ticketRequired,

        needsHousing:
          customer.needsHousing,

        confirmed:
          customer.confirmed,

        note:
          Array.isArray(customer.note)
            ? [...customer.note]
            : customer.note || [],

        programPrice:
          customer.programPrice,

        agreedPrice:
          customer.agreedPrice,

        createdAt:
          customer.createdAt,

        updatedAt:
          customer.updatedAt,
      }));

    // =====================================================
    // PROCESS EACH CUSTOMER
    // =====================================================
    //
    // IMPORTANT:
    // NO AUDIT IS CREATED HERE.
    //
    // No:
    // - passport audit
    // - visa audit
    // - ticket audit
    // - account audit
    // - responsible customer audit
    // - individual customer audit
    //
    // Only ONE audit is created after all deletions.
    //
    // =====================================================

    let deletedCustomersCount = 0;
    let deletedAccountsCount = 0;

    const deletedCustomerIds = [];
    const deletedAccountIds = [];

    for (const customer of customers) {
      const accountId =
        customer.accountId;

      // =====================================================
      // DELETE PASSPORTS
      // =====================================================

      await Passport.deleteMany({
        customerId: customer._id,
      });

      // =====================================================
      // DELETE VISAS
      // =====================================================

      await Visa.deleteMany({
        customerId: customer._id,
      });

      // =====================================================
      // DELETE TICKETS
      // =====================================================

      await Ticket.deleteMany({
        customerId: customer._id,
      });

      // =====================================================
      // DELETE CUSTOMER
      // =====================================================

      await Customer.findByIdAndDelete(
        customer._id,
      );

      deletedCustomersCount++;

      deletedCustomerIds.push(
        customer._id,
      );

      // =====================================================
      // ACCOUNT CLEANUP
      // =====================================================
      //
      // We still clean accounts.
      //
      // But we DO NOT create any account audit.
      //
      // =====================================================

      if (accountId) {
        const remaining =
          await Customer.countDocuments({
            accountId,
          });

        // ===================================================
        // DELETE EMPTY ACCOUNT
        // ===================================================

        if (remaining === 0) {
          const paymentCount =
            await Payment.countDocuments({
              accountId,
            });

          if (paymentCount === 0) {
            const deletedAccount =
              await Account.findByIdAndDelete(
                accountId,
              );

            if (deletedAccount) {
              deletedAccountsCount++;

              deletedAccountIds.push(
                deletedAccount._id,
              );
            }
          }
        }

        // ===================================================
        // UPDATE ACCOUNT
        // ===================================================

        else {
          const account =
            await Account.findById(
              accountId,
            );

          if (
            account &&
            String(
              account.responsibleCustomerId,
            ) === String(customer._id)
          ) {
            const newResponsibleCustomer =
              await Customer.findOne({
                accountId,
              }).sort({
                createdAt: 1,
              });

            account.responsibleCustomerId =
              newResponsibleCustomer
                ? newResponsibleCustomer._id
                : null;

            await account.save();
          }

          await recalculateAccountPrices(
            accountId,
          );
        }
      }
    }

    // =====================================================
    // ONE BULK CUSTOMER DELETE AUDIT
    // =====================================================

    await auditCustomerDeleted({
      customer:
        customers[0],

      userId:
        req.user.id,

      description:
        `تم حذف ${deletedCustomersCount} معتمرين من رحلة ${tripName}.`,

      oldData: {
        action: "bulk_delete",

        trip: {
          _id: tripId,

          name: tripName,
        },

        count:
          deletedCustomersCount,

        customers:
          deletedCustomersOldData,
      },
    });

    // =====================================================
    // RESPONSE
    // =====================================================

    return res.json({
      message:
        `تم حذف ${deletedCustomersCount} معتمرين من رحلة ${tripName}.`,

      deletedCustomersCount,

      deletedAccountsCount,

      deletedCustomerIds,

      deletedAccountIds,
    });
  } catch (error) {
    console.error(
      "DELETE MANY CUSTOMERS ERROR:",
      error,
    );

    return res.status(500).json({
      message:
        error.message ||
        "Failed to delete customers",
    });
  }
};