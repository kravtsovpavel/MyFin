-- Restores the previous access configuration, without deleting any data.
-- Keep hardening during a UI rollback: it is compatible with the old client.
-- Only use this SQL if reverting the security change itself is necessary.
BEGIN;
DROP POLICY IF EXISTS "Transaction category ownership" ON public.transactions;
ALTER FUNCTION public.update_updated_at_column() RESET search_path;
GRANT EXECUTE ON FUNCTION public.create_profile_for_new_user() TO PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_updated_at_column() TO PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_monthly_stats(uuid, integer, integer) TO PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.profiles, public.categories, public.transactions TO anon, authenticated;
DO $rollback$
DECLARE item record;
BEGIN
 FOR item IN SELECT policyname,tablename FROM pg_policies WHERE schemaname='public' AND tablename IN ('profiles','categories','transactions') LOOP
  EXECUTE format('ALTER POLICY %I ON public.%I TO PUBLIC',item.policyname,item.tablename);
 END LOOP;
END;
$rollback$;
COMMIT;
