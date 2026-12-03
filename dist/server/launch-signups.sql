begin;

create table if not exists public.launch_signups (
    email text primary key check (email = lower(trim(email)) and char_length(email) between 3 and 254),
    signed_up_at timestamptz not null default now()
);

alter table public.launch_signups
    add column if not exists source_page text;

alter table public.launch_signups
    drop constraint if exists launch_signups_source_page_check;

alter table public.launch_signups
    add constraint launch_signups_source_page_check check (source_page in (
        'sign-up', 'sign-in', 'under-construction',
        'preview-plans', 'preview-coverage', 'preview-why-kall', 'preview-help',
        'preview-about', 'preview-careers', 'preview-activate'
    ));

alter table public.launch_signups enable row level security;
revoke all on table public.launch_signups from public, anon, authenticated;
grant select, insert on table public.launch_signups to service_role;

create table if not exists public.pending_launch_signups (
    email text primary key,
    source_page text,
    token_hash text not null unique,
    requested_at timestamptz not null default now(),
    expires_at timestamptz not null default (now() + interval '24 hours')
);

create index if not exists pending_launch_signups_expiry on public.pending_launch_signups (expires_at);
alter table public.pending_launch_signups enable row level security;
revoke all on table public.pending_launch_signups from public, anon, authenticated;
grant select, insert, update, delete on table public.pending_launch_signups to service_role;

create or replace function public.request_launch_confirmation(
    signup_email text, signup_source text, confirmation_hash text
) returns boolean language plpgsql set search_path = '' as $$
begin
    delete from public.pending_launch_signups where expires_at <= now();
    if exists (select 1 from public.launch_signups where email = signup_email) then
        return false;
    end if;

    insert into public.pending_launch_signups as pending (email, source_page, token_hash)
    values (signup_email, signup_source, confirmation_hash)
    on conflict (email) do update set
        token_hash = excluded.token_hash,
        requested_at = excluded.requested_at,
        expires_at = excluded.expires_at
    where pending.requested_at <= now() - interval '1 hour';
    if not found then
        return false;
    end if;

    if exists (select 1 from public.launch_signups where email = signup_email) then
        delete from public.pending_launch_signups where token_hash = confirmation_hash;
        return false;
    end if;
    return true;
end;
$$;

create or replace function public.confirm_launch_signup(confirmation_hash text)
returns boolean language plpgsql set search_path = '' as $$
declare
    pending public.pending_launch_signups%rowtype;
begin
    delete from public.pending_launch_signups
    where token_hash = confirmation_hash and expires_at > now()
    returning * into pending;
    if not found then
        return false;
    end if;

    insert into public.launch_signups (email, source_page)
    values (pending.email, pending.source_page)
    on conflict (email) do nothing;
    return true;
end;
$$;

revoke all on function public.request_launch_confirmation(text, text, text) from public, anon, authenticated;
revoke all on function public.confirm_launch_signup(text) from public, anon, authenticated;
grant execute on function public.request_launch_confirmation(text, text, text) to service_role;
grant execute on function public.confirm_launch_signup(text) to service_role;

commit;
