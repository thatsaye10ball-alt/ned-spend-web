import type { APIRoute } from "astro";
import { serverEnv, autoFulfill } from "@/lib/server/api";
export const prerender = false;
export const POST: APIRoute = ({ request, locals }) => autoFulfill(serverEnv(locals), request);
