import type { APIRoute } from "astro";
import { serverEnv, adminRefund } from "@/lib/server/api";
export const prerender = false;
export const POST: APIRoute = ({ request, locals }) => adminRefund(serverEnv(locals), request);
