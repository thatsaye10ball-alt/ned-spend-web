import type { APIRoute } from "astro";
import { serverEnv, cjImport } from "@/lib/server/api";
export const prerender = false;
export const POST: APIRoute = ({ request, locals }) => cjImport(serverEnv(locals), request);
