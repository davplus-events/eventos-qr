import { createClient } from "@supabase/supabase-js";
const {
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  OWNER_EMAIL,
  ORGANIZATION_NAME,
} = process.env;
if (
  !SUPABASE_URL ||
  !SUPABASE_SERVICE_ROLE_KEY ||
  !OWNER_EMAIL ||
  !ORGANIZATION_NAME
)
  throw Error(
    "Configura SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OWNER_EMAIL y ORGANIZATION_NAME en un archivo local protegido.",
  );
if (!process.argv.includes("--apply"))
  throw Error(
    "Esta operación asigna propiedad de organización. Revisa las variables y vuelve a ejecutar con --apply.",
  );
const client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
let user;
for (let page = 1; page <= 100; page++) {
  const { data, error } = await client.auth.admin.listUsers({
    page,
    perPage: 100,
  });
  if (error) throw error;
  user = data.users.find(
    (u) => u.email?.toLowerCase() === OWNER_EMAIL.toLowerCase(),
  );
  if (user || data.users.length < 100) break;
}
if (!user?.email_confirmed_at)
  throw Error(
    "El propietario debe iniciar sesión y verificar su correo primero. No se crean cuentas ni se envían correos desde este script.",
  );
let { data: org, error } = await client
  .from("organizations")
  .select("id")
  .eq("name", ORGANIZATION_NAME)
  .maybeSingle();
if (error) throw error;
if (!org) {
  const created = await client
    .from("organizations")
    .insert({ name: ORGANIZATION_NAME })
    .select("id")
    .single();
  if (created.error) throw created.error;
  org = created.data;
}
const member = await client
  .from("organization_members")
  .upsert({ organization_id: org.id, user_id: user.id });
if (member.error) throw member.error;
console.log("Propietario configurado. Organización:", org.id);
