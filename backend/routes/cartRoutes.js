const express = require("express");
const cartService = require("../services/cartService");
const { optionalAuth } = require("../middleware/authMiddleware");

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const owner = (req) => cartService.resolveOwner(req.user, req.query.guestId || req.body?.guestId);

router.use(optionalAuth);

// @route GET /api/cart?guestId=
router.get(
  "/",
  wrap(async (req, res) => {
    res.json(await cartService.view(owner(req)));
  })
);

// @route POST /api/cart — add a menu item or a custom cake
router.post(
  "/",
  wrap(async (req, res) => {
    const o = owner(req);
    const { lineId, name } = await cartService.addLine(o, req.body);
    res.status(201).json({ ...(await cartService.view(o)), addedLineId: lineId, addedName: name });
  })
);

// @route PUT /api/cart/:lineId — change quantity or add-ons
router.put(
  "/:lineId",
  wrap(async (req, res) => {
    const o = owner(req);
    await cartService.updateLine(o, req.params.lineId, req.body);
    res.json(await cartService.view(o));
  })
);

// @route DELETE /api/cart/:lineId
router.delete(
  "/:lineId",
  wrap(async (req, res) => {
    const o = owner(req);
    await cartService.removeLine(o, req.params.lineId);
    res.json(await cartService.view(o));
  })
);

// @route POST /api/cart/merge — move a guest box into the signed-in account
router.post(
  "/merge",
  wrap(async (req, res) => {
    if (!req.user) return res.status(401).json({ message: "Please sign in" });
    await cartService.mergeGuestCart(req.user, req.body.guestId);
    res.json(await cartService.view({ user: req.user._id }));
  })
);

module.exports = router;
