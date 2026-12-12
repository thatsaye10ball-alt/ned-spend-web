import type { APIRoute } from "astro";
import { serverEnv, adminSetTracking } from "@/lib/server/api";
export const prerender = false;
export const POST: APIRoute = ({ request, locals }) => adminSetTracking(serverEnv(locals), request);
