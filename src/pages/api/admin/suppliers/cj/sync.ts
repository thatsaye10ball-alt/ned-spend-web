import type { APIRoute } from "astro";
import { serverEnv, cjSync } from "@/lib/server/api";
export const prerender = false;
export const POST: APIRoute = ({ request, locals }) => cjSync(serverEnv(locals), request);
