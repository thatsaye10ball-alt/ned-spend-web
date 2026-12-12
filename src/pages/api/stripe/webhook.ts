import type { APIRoute } from "astro";
import { serverEnv, stripeWebhook } from "@/lib/server/api";
export const prerender = false;
export const POST: APIRoute = ({ request, locals }) => stripeWebhook(serverEnv(locals), request);
