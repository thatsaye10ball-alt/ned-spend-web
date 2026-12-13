import type { APIRoute } from "astro";
import { serverEnv, printfulImport } from "@/lib/server/api";
export const prerender = false;
export const POST: APIRoute = ({ request, locals }) => printfulImport(serverEnv(locals), request);
