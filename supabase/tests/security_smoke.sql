-- Structural security smoke tests for the live Tuuza Supabase schema.
-- Run against a disposable/staging database or a read-only SQL review session.
-- This file performs assertions only; it does not mutate application data.

do $$
declare
  v_unprotected_tables text;
begin
  select string_agg(format('%I.%I', schemaname, tablename), ', ')
    into v_unprotected_tables
  from pg_tables
  where schemaname='public' and not rowsecurity;

  if v_unprotected_tables is not null then
    raise exception 'RLS is disabled on public tables: %', v_unprotected_tables;
  end if;

  if has_function_privilege('anon', to_regprocedure('public.create_organization(text,text,text,text,text,text,text,text)'), 'EXECUTE')
     or has_function_privilege('anon', to_regprocedure('public.add_org_member_by_email(uuid,text,text)'), 'EXECUTE')
     or has_function_privilege('anon', to_regprocedure('public.create_procurement_order(uuid,uuid,jsonb,text)'), 'EXECUTE')
     or has_function_privilege('anon', to_regprocedure('public.import_medicine_reference(jsonb)'), 'EXECUTE')
     or has_function_privilege('anon', to_regprocedure('public.record_demo_payment(uuid,text,boolean)'), 'EXECUTE')
     or has_function_privilege('anon', to_regprocedure('public.update_procurement_order_status(uuid,text,text)'), 'EXECUTE')
     or has_function_privilege('anon', to_regprocedure('public.review_verification_submission(uuid,text,text)'), 'EXECUTE') then
    raise exception 'An anonymous role can execute a privileged marketplace RPC';
  end if;

  if not has_function_privilege('authenticated', to_regprocedure('public.create_organization(text,text,text,text,text,text,text,text)'), 'EXECUTE')
     or not has_function_privilege('authenticated', to_regprocedure('public.create_procurement_order(uuid,uuid,jsonb,text)'), 'EXECUTE')
     or not has_function_privilege('authenticated', to_regprocedure('public.review_verification_submission(uuid,text,text)'), 'EXECUTE') then
    raise exception 'Required authenticated RPC grants are missing';
  end if;

  if exists (
    select 1 from storage.buckets
    where id='verification-documents' and public=true
  ) then
    raise exception 'Verification document bucket must remain private';
  end if;

  if position('expires_on' in pg_get_functiondef(to_regprocedure('private.create_procurement_order(uuid,uuid,jsonb,text)'))) = 0 then
    raise exception 'Order creation does not reject expired supplier offers';
  end if;

  if not exists (
    select 1 from pg_trigger
    where tgname='protect_business_identity' and not tgisinternal
  ) then
    raise exception 'Business identity protection trigger is missing';
  end if;

  if not exists (
    select 1 from pg_trigger
    where tgname='protect_business_verification_state' and not tgisinternal
  ) then
    raise exception 'Self-verification prevention trigger is missing';
  end if;

  if exists (
    select 1 from pg_policies
    where schemaname='public' and roles @> array['authenticated']::name[]
    group by tablename,cmd
    having count(*)>1 and cmd='SELECT'
  ) then
    raise exception 'Duplicate permissive SELECT policies need review';
  end if;
end
$$;

select 'Tuuza structural security smoke tests passed' as result;
