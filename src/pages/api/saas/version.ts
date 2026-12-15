import type { APIRoute } from "astro";
import { json } from "@/lib/api/server";

export const GET: APIRoute = () =>
  json({ version: import.meta.env.PUBLIC_ORBITA_BUILD || "" });
