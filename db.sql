-- Habilita RLS
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'patient' check (role in ('patient','therapist')),
  full_name text,
  created_at timestamptz default now()
);
alter table public.profiles enable row level security;

create table public.journals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  mood text not null,
  intensity int not null check (intensity between 0 and 10),
  notes text,
  ts timestamptz not null default now()
);
alter table public.journals enable row level security;

-- vínculo terapeuta ↔ paciente
create table public.therapist_patients (
  therapist_id uuid not null references public.profiles(id) on delete cascade,
  patient_id   uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (therapist_id, patient_id)
);
alter table public.therapist_patients enable row level security;

-- POLICIES

-- profiles: cada um lê só o próprio; terapeuta lê o próprio
create policy "read own profile" on public.profiles
for select using ( auth.uid() = id );

-- journals:
-- paciente pode inserir/lêr/editar/excluir apenas os próprios
create policy "patient select own" on public.journals
for select using ( auth.uid() = user_id );

create policy "patient insert own" on public.journals
for insert with check ( auth.uid() = user_id );

create policy "patient update own" on public.journals
for update using ( auth.uid() = user_id );

create policy "patient delete own" on public.journals
for delete using ( auth.uid() = user_id );

-- terapeuta pode SELECT dos pacientes vinculados
create policy "therapist read linked patients" on public.journals
for select using (
  exists (
    select 1 from public.therapist_patients tp
    where tp.therapist_id = auth.uid()
      and tp.patient_id   = journals.user_id
  )
);

-- therapist_patients: cada um lê seus vínculos
create policy "read links as therapist or patient" on public.therapist_patients
for select using (
  auth.uid() = therapist_id or auth.uid() = patient_id
);

-- Corrige a policy de perfis pra terapeuta ler pacientes vinculados
drop policy if exists "therapist can read linked patient profiles" on public.profiles;

create policy "therapist can read linked patient profiles"
on public.profiles
for select
using (
  auth.uid() = id
  or exists (
    select 1 from public.therapist_patients tp
    where tp.therapist_id = auth.uid()
      and tp.patient_id   = profiles.id
  )
);

