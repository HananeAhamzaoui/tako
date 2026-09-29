const customerQueries = require("./customer/customerQueries");
const customerCreate = require("./customer/customerCreate");
const customerMove = require("./customer/customerMove");
const customerUpdate = require("./customer/customerUpdate");
const customerDelete = require("./customer/customerDelete");

module.exports = {
  ...customerQueries,
  ...customerCreate,
  ...customerMove,
  ...customerUpdate,
  ...customerDelete,
};