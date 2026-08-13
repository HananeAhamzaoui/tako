function permission(required) {
  return (req, res, next) => {
    if (!req.user.permissions.includes(required)) {
      return res.status(403).json({
        message: "Forbidden",
      });
    }

    next();
  };
}

module.exports = permission;
