import express from "express";
import { handleWebhook } from "../controllers/stripeWebhookController.js";

const router = express.Router();

// Stripe webhook endpoint – uses express.raw() to preserve the raw request body for signature verification
router.post(
    '/',
    express.raw({type: 'application/json'}),
    handleWebhook
);

export default router;