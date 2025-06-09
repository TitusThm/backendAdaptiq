import Stripe from "stripe";
import dotenv from "dotenv";

dotenv.config();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

(async () => {
    try {
      await stripe.customers.list({ limit: 1 }); // harmloser API-Call
      console.log('Stripe initialized and connection verified.');
    } catch (err) {
      console.error('Stripe initialization failed:', err.message);
    }
  })();

export default stripe;