import type { APIRoute } from "astro";
import { serverEnv, orderDetail } from "@/lib/server/api";
export const prerender = false;
export const GET: APIRoute = ({ request, locals, params }) => orderDetail(serverEnv(locals), request, params.id ?? "");
