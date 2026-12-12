import type { APIRoute } from "astro";
import { serverEnv, listOrders } from "@/lib/server/api";
export const prerender = false;
export const GET: APIRoute = ({ request, locals }) => listOrders(serverEnv(locals), request);
