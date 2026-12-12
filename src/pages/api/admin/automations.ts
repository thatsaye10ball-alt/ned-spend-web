import type { APIRoute } from "astro";
import { json, AUTOMATIONS } from "@/lib/server/api";
export const prerender = false;
export const GET: APIRoute = () => json({ automations: AUTOMATIONS, autoBuy: false });
