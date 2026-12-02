-- Let a signed-in user check their own reviewer status without exposing the reviewer directory.
drop policy if exists medicine_information_reviewer_self_read on public.medicine_information_reviewers;
create policy medicine_information_reviewer_self_read on public.medicine_information_reviewers
  for select to authenticated using (user_id = (select auth.uid()) or private.is_platform_admin());

create or replace function public.is_medicine_information_reviewer()
returns boolean
language sql
stable
security definer
set search_path = public, private, auth, pg_temp
as $function$
  select exists (
    select 1 from public.medicine_information_reviewers r
    where r.user_id = auth.uid() and r.active
  );
$function$;

revoke all on function public.is_medicine_information_reviewer() from public, anon;
grant execute on function public.is_medicine_information_reviewer() to authenticated;
