export default { enabled: process.env.BOOKS_ENABLED === "true" && !!process.env.STRIPE_SECRET_KEY };
