import type { APIRoute } from "astro";
import { serverEnv, approveProduct } from "@/lib/server/api";
export const prerender = false;
export const POST: APIRoute = ({ request, locals }) => approveProduct(serverEnv(locals), request);
