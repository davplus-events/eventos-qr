import { createClient } from "@supabase/supabase-js";
export function env(name: string) {
  const value = Deno.env.get(name);
  if (!value) throw new Error("server_configuration_missing");
  return value;
}
export function adminClient() {
  return createClient(
    env("SUPABASE_URL"),
    Deno.env.get("SUPABASE_SECRET_KEY") || env("SUPABASE_SERVICE_ROLE_KEY"),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
export async function rpc(name: string, args: Record<string, unknown>) {
  const { data, error } = await adminClient().rpc(name, args);
  if (error) {
    if (error.code === "23P01") throw new Error("assignment_conflict");
    if (error.code === "23514") throw new Error("invalid_values");
    throw new Error(error.message);
  }
  return data;
}
