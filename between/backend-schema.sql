begin;
create table public.between_capabilities (
 token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
 group_id uuid not null,
 slot text not null check(slot in ('a','b')),
 can_write boolean not null
);
create index between_capabilities_group_slot on public.between_capabilities(group_id,slot);
create table public.between_documents (
 group_id uuid not null,
 id text not null check (char_length(id) between 1 and 80),
 owner text not null check(owner in ('a','b')),
 kind text not null check(kind in ('letter','photo','profile')),
 revision integer not null default 1 check(revision>=1),
 payload text not null check(octet_length(payload) between 32 and 1800000),
 updated_at timestamptz not null default now(),
 primary key (group_id,owner,id),
 check ((kind='letter' and id='letter') or (kind='profile' and id='profile') or (kind='photo' and id ~ '^[0-9a-f-]{36}$'))
);
alter table public.between_capabilities enable row level security;
alter table public.between_documents enable row level security;
revoke all on public.between_capabilities, public.between_documents from public,anon,authenticated;
grant select on public.between_capabilities to anon,authenticated;
grant select,insert,update(payload,revision,updated_at),delete on public.between_documents to anon,authenticated;
create policy between_capability_read on public.between_capabilities for select to anon,authenticated using (token_hash=encode(sha256(convert_to(coalesce(nullif(current_setting('request.headers',true),'')::jsonb->>'x-client-info',''),'UTF8')),'hex'));
create policy between_document_read on public.between_documents for select to anon,authenticated using (exists (select 1 from public.between_capabilities c where c.group_id=between_documents.group_id and (c.can_write or between_documents.kind in ('photo','profile') or between_documents.owner<>c.slot)));
create policy between_document_insert on public.between_documents for insert to anon,authenticated with check (kind in ('letter','photo') and exists (select 1 from public.between_capabilities c where c.group_id=between_documents.group_id and c.slot=between_documents.owner and c.can_write));
create policy between_document_update on public.between_documents for update to anon,authenticated using (kind in ('letter','photo') and exists (select 1 from public.between_capabilities c where c.group_id=between_documents.group_id and c.slot=between_documents.owner and c.can_write)) with check (kind in ('letter','photo') and exists (select 1 from public.between_capabilities c where c.group_id=between_documents.group_id and c.slot=between_documents.owner and c.can_write));
create policy between_document_delete on public.between_documents for delete to anon,authenticated using (kind='photo' and exists (select 1 from public.between_capabilities c where c.group_id=between_documents.group_id and c.slot=between_documents.owner and c.can_write));
commit;