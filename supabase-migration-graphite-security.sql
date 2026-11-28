-- Backwards-compatible hardening; no financial records or schema columns change.
BEGIN;
ALTER FUNCTION public.update_updated_at_column() SET search_path = '';
REVOKE EXECUTE ON FUNCTION public.create_profile_for_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_monthly_stats(uuid, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_monthly_stats(uuid, integer, integer) TO authenticated;
REVOKE ALL ON TABLE public.profiles, public.categories, public.transactions FROM anon;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE public.profiles, public.categories, public.transactions FROM authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.categories, public.transactions TO authenticated;
DO $hardening$
DECLARE item record;
BEGIN
 FOR item IN SELECT policyname, tablename FROM pg_policies WHERE schemaname='public' AND tablename IN ('profiles','categories','transactions') LOOP
  EXECUTE format('ALTER POLICY %I ON public.%I TO authenticated',item.policyname,item.tablename);
 END LOOP;
END;
$hardening$;
DROP POLICY IF EXISTS "Transaction category ownership" ON public.transactions;
CREATE POLICY "Transaction category ownership" ON public.transactions AS RESTRICTIVE FOR ALL TO authenticated
USING ((SELECT auth.uid()) = user_id)
WITH CHECK (
 (SELECT auth.uid()) = user_id
 AND (category_id IS NULL OR EXISTS (
   SELECT 1 FROM public.categories c
   WHERE c.id = transactions.category_id AND c.user_id = (SELECT auth.uid()) AND c.type = transactions.type
 ))
);
COMMIT;
