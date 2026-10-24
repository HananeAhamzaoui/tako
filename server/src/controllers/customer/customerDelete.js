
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
  auditAccountDeleted,
} = require("../../audits");

// =====================================================
// AUDIT HELPER
// =====================================================

const runAudit = async (auditFunction, data) => {
  try {
    await auditFunction(data);
  } catch (error) {
    console.error("AUDIT ERROR:", error);
  }
};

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

    const userId = req.user.id;

    const customer = await Customer.findById(
      req.params.id,
    ).populate({
      path: "tripId",
      select: "_id name",
    });

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    const accountId = customer.accountId;
    const customerName = getCustomerName(customer);
    const tripName = customer.tripId?.name || "غير محددة";

    // =====================================================
    // GET ACCOUNT BEFORE DELETE
    // =====================================================

    let accountBeforeDelete = null;

    if (accountId) {
      accountBeforeDelete = await Account.findById(
        accountId,
      )
        .populate({
          path: "responsibleCustomerId",
          select: "firstName lastName fullName name",
        })
        .populate({
          path: "tripId",
          select: "_id name",
        });
    }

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

    await Customer.findByIdAndDelete(customer._id);

    // =====================================================
    // AUDIT CUSTOMER DELETION
    // =====================================================

    await runAudit(auditCustomerDeleted, {
      customer,
      userId,
      context: {
        customerName,
        tripName,
      },
    });

    // =====================================================
    // ACCOUNT CLEANUP
    // =====================================================

    if (accountId) {
      const remaining = await Customer.countDocuments({
        accountId,
      });

      // =====================================================
      // DELETE EMPTY ACCOUNT
      // =====================================================

      if (remaining === 0) {
        const paymentCount = await Payment.countDocuments({
          accountId,
        });

        if (paymentCount === 0) {
          const deletedAccount = await Account.findByIdAndDelete(
            accountId,
          );

          // ===============================================
          // AUDIT ACCOUNT DELETION
          // ===============================================

          if (deletedAccount) {
            const responsibleCustomer =
              accountBeforeDelete?.responsibleCustomerId;

            const responsibleCustomerName =
              responsibleCustomer
                ? getCustomerName(responsibleCustomer)
                : customerName;

            await runAudit(auditAccountDeleted, {
              account: accountBeforeDelete || deletedAccount,
              userId,
              context: {
                responsibleCustomerName,
                tripName:
                  accountBeforeDelete?.tripId?.name ||
                  tripName,
              },
            });
          }
        }
      }

      // =====================================================
      // UPDATE ACCOUNT
      // =====================================================

      else {
        const account = await Account.findById(accountId);

        if (
          account &&
          String(account.responsibleCustomerId) ===
          String(customer._id)
        ) {
          const newResponsibleCustomer = await Customer.findOne({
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

        await recalculateAccountPrices(accountId);
      }
    }

    // =====================================================
    // RESPONSE
    // =====================================================

    return res.json({
      message: "Customer deleted",
    });
  } catch (error) {
    console.error("DELETE CUSTOMER ERROR:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE MANY CUSTOMERS
// =====================================================

exports.deleteCustomersMany = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message: "Authenticated user not found",
      });
    }

    const userId = req.user.id;
    const { customerIds } = req.body;

    // =====================================================
    // VALIDATION
    // =====================================================

    if (
      !Array.isArray(customerIds) ||
      customerIds.length === 0
    ) {
      return res.status(400).json({
        message: "يجب اختيار عميل واحد على الأقل للحذف.",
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
        message: "لم يتم اختيار أي عميل صالح للحذف.",
      });
    }

    // =====================================================
    // LOAD CUSTOMERS
    // =====================================================

    const customers = await Customer.find({
      _id: {
        $in: uniqueCustomerIds,
      },
    }).populate({
      path: "tripId",
      select: "_id name",
    });

    if (customers.length === 0) {
      return res.status(404).json({
        message: "لم يتم العثور على العملاء المحددين.",
      });
    }

    // =====================================================
    // PROCESS EACH CUSTOMER
    // =====================================================

    let deletedCustomersCount = 0;
    let deletedAccountsCount = 0;

    const deletedCustomerIds = [];
    const deletedAccountIds = [];

    for (const customer of customers) {
      const accountId = customer.accountId;
      const customerName = getCustomerName(customer);
      const tripName = customer.tripId?.name || "غير محددة";

      // ===================================================
      // GET ACCOUNT BEFORE CUSTOMER DELETION
      // ===================================================

      let accountBeforeDelete = null;

      if (accountId) {
        accountBeforeDelete = await Account.findById(
          accountId,
        )
          .populate({
            path: "responsibleCustomerId",
            select: "firstName lastName fullName name",
          })
          .populate({
            path: "tripId",
            select: "_id name",
          });
      }

      // ===================================================
      // DELETE DOCUMENTS
      // ===================================================

      await Passport.deleteMany({
        customerId: customer._id,
      });

      await Visa.deleteMany({
        customerId: customer._id,
      });

      await Ticket.deleteMany({
        customerId: customer._id,
      });

      // ===================================================
      // DELETE CUSTOMER
      // ===================================================

      await Customer.findByIdAndDelete(customer._id);

      deletedCustomersCount++;

      deletedCustomerIds.push(customer._id);

      // ===================================================
      // AUDIT CUSTOMER DELETION
      // ===================================================

      await runAudit(auditCustomerDeleted, {
        customer,
        userId,
        context: {
          customerName,
          tripName,
        },
      });

      // ===================================================
      // ACCOUNT CLEANUP
      // ===================================================

      if (accountId) {
        const remaining = await Customer.countDocuments({
          accountId,
        });

        // ===============================================
        // DELETE EMPTY ACCOUNT
        // ===============================================

        if (remaining === 0) {
          const paymentCount = await Payment.countDocuments({
            accountId,
          });

          if (paymentCount === 0) {
            const deletedAccount = await Account.findByIdAndDelete(
              accountId,
            );

            if (deletedAccount) {
              deletedAccountsCount++;

              deletedAccountIds.push(deletedAccount._id);

              // =========================================
              // AUDIT ACCOUNT DELETION
              // =========================================

              const responsibleCustomer =
                accountBeforeDelete?.responsibleCustomerId;

              const responsibleCustomerName =
                responsibleCustomer
                  ? getCustomerName(responsibleCustomer)
                  : customerName;

              await runAudit(auditAccountDeleted, {
                account: accountBeforeDelete || deletedAccount,
                userId,
                context: {
                  responsibleCustomerName,
                  tripName:
                    accountBeforeDelete?.tripId?.name ||
                    tripName,
                },
              });
            }
          }
        }

        // ===============================================
        // UPDATE ACCOUNT
        // ===============================================

        else {
          const account = await Account.findById(accountId);

          if (
            account &&
            String(account.responsibleCustomerId) ===
            String(customer._id)
          ) {
            const newResponsibleCustomer = await Customer.findOne({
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

          await recalculateAccountPrices(accountId);
        }
      }
    }

    // =====================================================
    // RESPONSE
    // =====================================================

    return res.json({
      message: `تم حذف ${deletedCustomersCount} معتمرين من رحلة ${customers[0]?.tripId?.name || "غير محددة"
        }.`,
      deletedCustomersCount,
      deletedAccountsCount,
      deletedCustomerIds,
      deletedAccountIds,
    });
  } catch (error) {
    console.error("DELETE MANY CUSTOMERS ERROR:", error);

    return res.status(500).json({
      message:
        error.message || "Failed to delete customers",
    });
  }
};
