const sequelize = require("../config/db");

const MenuItem = require("./menuItem");
const Order = require("./Order");
const Staff = require("./User");

// Associations
Order.belongsTo(Staff, {
  foreignKey: "staffId",
  as: "staff",
});

Staff.hasMany(Order, {
  foreignKey: "staffId",
  as: "orders",
});

module.exports = {
  sequelize,
  MenuItem,
  Order,
  Staff,
};