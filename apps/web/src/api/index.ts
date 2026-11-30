import { createDemoApi } from "./demo";
import { createSupabaseApi } from "./supabase";
import type { ClubApi } from "./types";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Supabase quando configurado; caso contrário, modo demonstração em memória. */
export const api: ClubApi = url && key ? createSupabaseApi(url, key) : createDemoApi();
export * from "./types";
