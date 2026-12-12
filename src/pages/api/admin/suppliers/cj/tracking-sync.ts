import type { APIRoute } from "astro";
import { serverEnv, cjTrackingSync } from "@/lib/server/api";
export const prerender = false;
export const POST: APIRoute = ({ request, locals }) => cjTrackingSync(serverEnv(locals), request);
