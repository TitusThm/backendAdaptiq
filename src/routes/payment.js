import express from "express";
import { verifyToken } from "../middleware/verifyToken.js";
import { createCheckoutSession, createPortalSession } from "../controllers/paymentController.js";

const router = express.Router();

// POST request to create a new stripe checkout session
// It's used to redirect the user to Stripe's hosted payment page.
router.post("/create-checkout-session", verifyToken, createCheckoutSession);

// POST request to create a customer portal session
router.post("/create-portal-session", verifyToken, createPortalSession);

export default router;