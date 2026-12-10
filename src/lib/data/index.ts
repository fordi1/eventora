import type { Api } from "./api";
import { createDemoApi } from "./demo";
import { createSupabaseApi } from "./supabase";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isDemoMode = !url || !key;

let api: Api | undefined;

/** Supabase when it is configured, otherwise the in-browser demo database. Browser only. */
export function getApi(): Api {
  api ??= isDemoMode ? createDemoApi(window.localStorage) : createSupabaseApi(url!, key!);
  return api;
}
