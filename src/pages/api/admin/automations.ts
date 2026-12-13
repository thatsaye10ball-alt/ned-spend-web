import type { APIRoute } from "astro";
import { serverEnv, json, AUTOMATIONS, autoBuyEnabled } from "@/lib/server/api";
export const prerender = false;
export const GET: APIRoute = ({ locals }) => json({ automations: AUTOMATIONS, autoBuy: autoBuyEnabled(serverEnv(locals)) });
