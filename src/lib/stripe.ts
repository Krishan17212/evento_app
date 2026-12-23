import "server-only";
import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_missing");

export const isTestMode = () => (process.env.STRIPE_SECRET_KEY || "").startsWith("sk_test_");
