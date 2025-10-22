// auth.js — compatível com HTML puro (sem bundler)

// checagem básica
if (!window.__SUPABASE_URL__ || !window.__SUPABASE_ANON__) {
  console.error("env.js não carregado: defina __SUPABASE_URL__ e __SUPABASE_ANON__");
}

const supa = window.supabase.createClient(
  window.__SUPABASE_URL__,
  window.__SUPABASE_ANON__
);

// deixa acessível global (se quiser usar em outros scripts)
window.supa = supa;

async function ensureProfile(userId, fullName, roleHint) {
  const payload = { id: userId };
  if (fullName) payload.full_name = fullName;
  if (roleHint) payload.role = roleHint; // 'patient' | 'therapist'
  await supa.from("profiles").upsert(payload, { onConflict: "id" });
}

// ===== Funções GLOBAIS (anexa no window pra página enxergar) =====
window.getSession = async () => {
  const { data: { session } } = await supa.auth.getSession();
  return session;
};

window.signUpWithPassword = async ({ email, password, fullName, role = "patient" }) => {
  const { data, error } = await supa.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, role } },
  });
  if (error) throw error;
  if (data.user) await ensureProfile(data.user.id, fullName, role);
  return data;
};

window.signInWithPassword = async ({ email, password }) => {
  const { data, error } = await supa.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
};

window.resetPassword = async (email, redirectTo) => {
  const { error } = await supa.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) throw error;
  return true;
};

window.signOut = async () => { await supa.auth.signOut(); };
