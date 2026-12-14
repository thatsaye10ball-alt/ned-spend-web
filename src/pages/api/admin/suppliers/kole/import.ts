import type { APIRoute } from "astro";
import { serverEnv, koleImport } from "@/lib/server/api";
export const prerender = false;
export const POST: APIRoute = ({ request, locals }) => koleImport(serverEnv(locals), request);
