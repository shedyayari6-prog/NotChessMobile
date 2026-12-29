-- 1) Chat: no tables, nothing saved. These rules let only you listen to your private inbox.
create policy "room chat read" on realtime.messages for select to authenticated
  using (realtime.topic() like 'chat:%' or realtime.topic() like 'inbox:' || auth.uid() || ':%');
create policy "room chat write" on realtime.messages for insert to authenticated
  with check (realtime.topic() like 'chat:%' or realtime.topic() like 'inbox:%');

-- 2) Free shop. CHECK FIRST: the wallet table below (public.wallets, user_id) is an ASSUMPTION.
--    Run  select pg_get_functiondef('public.my_wallet'::regproc);  and adjust the UPDATE to match.
create table public.shop_bundles (id text primary key, currency text not null check (currency in ('gold','gems')), amount int not null, active boolean not null default true);
insert into public.shop_bundles (id, currency, amount) values
  ('gold_510','gold',510), ('gold_1020','gold',1020), ('gold_2060','gold',2060),
  ('gems_160','gems',160), ('gems_500','gems',500), ('gems_1020','gems',1020);
create table public.shop_claims (key uuid primary key, user_id uuid not null, bundle text not null, at timestamptz not null default now());
alter table public.shop_bundles enable row level security;
alter table public.shop_claims enable row level security;

create function public.claim_shop_bundle(p_id text, p_key uuid) returns json
language plpgsql security definer set search_path = public as $$
declare b shop_bundles;
begin
  if auth.uid() is null then raise exception 'Log in first'; end if;
  select * into b from shop_bundles where id = p_id and active;
  if not found then raise exception 'This offer is not available'; end if;
  insert into shop_claims (key, user_id, bundle) values (p_key, auth.uid(), p_id) on conflict do nothing;
  if found then
    update wallets set gold = gold + case when b.currency = 'gold' then b.amount else 0 end,
                       gems = gems + case when b.currency = 'gems' then b.amount else 0 end
     where user_id = auth.uid();
    if not found then raise exception 'Wallet not found'; end if;
  end if;
  return (select row_to_json(w) from my_wallet() w);
end $$;
revoke all on function public.claim_shop_bundle(text, uuid) from public, anon;
grant execute on function public.claim_shop_bundle(text, uuid) to authenticated;

-- To end the free offer later:  update public.shop_bundles set active = false;
