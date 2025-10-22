const roleScreen = document.getElementById('roleScreen');
const btnPaciente = document.getElementById('btnPaciente');
const btnTerapeuta = document.getElementById('btnTerapeuta');

btnPaciente.onclick = () => selectRole('patient');
btnTerapeuta.onclick = () => selectRole('therapist');

async function selectRole(role){
  roleScreen.classList.add('hidden');

  // se já tiver logado, atualiza no banco
  if(session?.user){
    await supa.from('profiles').upsert({ id: session.user.id, role: role }, { onConflict: 'id' });
    await loadSession(); // recarrega sessão com papel certo
  } else {
    // se ainda não logou, guarda em memória pra salvar depois
    window.__chosenRole = role;
    document.getElementById('authModal').classList.remove('hidden');
  }
}

// depois do login, ao criar/garantir profile
async function ensureProfile(user){
  await supa.from('profiles').upsert(
    { id: user.id, role: window.__chosenRole || 'patient' }, 
    { onConflict: 'id' }
  );
}
