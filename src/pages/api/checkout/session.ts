import type { APIRoute } from "astro";
import { serverEnv, createCheckout } from "@/lib/server/api";
export const prerender = false;
export const POST: APIRoute = ({ request, locals }) => createCheckout(serverEnv(locals), request);
