import type { APIRoute } from "astro";
import { serverEnv, adminOrders } from "@/lib/server/api";
export const prerender = false;
export const GET: APIRoute = ({ locals, request }) => adminOrders(serverEnv(locals), request);
