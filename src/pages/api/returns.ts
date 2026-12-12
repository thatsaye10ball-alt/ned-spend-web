import type { APIRoute } from "astro";
import { serverEnv, createReturn } from "@/lib/server/api";
export const prerender = false;
export const POST: APIRoute = ({ request, locals }) => createReturn(serverEnv(locals), request);
