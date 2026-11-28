-- Temporary QA users and records are ALWAYS rolled back; no real user data changes.
BEGIN;
SELECT set_config('myfin.qa_a',gen_random_uuid()::text,true),set_config('myfin.qa_b',gen_random_uuid()::text,true),set_config('myfin.qa_cat_a',gen_random_uuid()::text,true),set_config('myfin.qa_cat_b',gen_random_uuid()::text,true);
INSERT INTO auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data)
VALUES(current_setting('myfin.qa_a')::uuid,'authenticated','authenticated','myfin-qa-a@example.invalid','{"provider":"google","providers":["google"]}','{}'),
 (current_setting('myfin.qa_b')::uuid,'authenticated','authenticated','myfin-qa-b@example.invalid','{"provider":"google","providers":["google"]}','{}');
INSERT INTO public.categories(id,user_id,name,type) VALUES
 (current_setting('myfin.qa_cat_a')::uuid,current_setting('myfin.qa_a')::uuid,'QA A','expense'),
 (current_setting('myfin.qa_cat_b')::uuid,current_setting('myfin.qa_b')::uuid,'QA B','expense');
INSERT INTO public.transactions(user_id,category_id,amount,type) VALUES
 (current_setting('myfin.qa_a')::uuid,current_setting('myfin.qa_cat_a')::uuid,1,'expense'),
 (current_setting('myfin.qa_b')::uuid,current_setting('myfin.qa_cat_b')::uuid,1,'expense');
SELECT set_config('request.jwt.claims',json_build_object('sub',current_setting('myfin.qa_a'),'role','authenticated')::text,true);
SET LOCAL ROLE authenticated;
DO $qa$
DECLARE changed integer; blocked boolean := false;
BEGIN
 IF (SELECT count(*) FROM public.profiles) <> 1 THEN RAISE EXCEPTION 'Profile RLS failed'; END IF;
 IF (SELECT count(*) FROM public.categories) <> 1 THEN RAISE EXCEPTION 'Category RLS failed'; END IF;
 IF (SELECT count(*) FROM public.transactions) <> 1 THEN RAISE EXCEPTION 'Transaction RLS failed'; END IF;
 UPDATE public.transactions SET comment='blocked' WHERE user_id=current_setting('myfin.qa_b')::uuid;
 GET DIAGNOSTICS changed=ROW_COUNT;
 IF changed <> 0 THEN RAISE EXCEPTION 'Cross-user update allowed'; END IF;
 DELETE FROM public.transactions WHERE user_id=current_setting('myfin.qa_b')::uuid;
 GET DIAGNOSTICS changed=ROW_COUNT;
 IF changed <> 0 THEN RAISE EXCEPTION 'Cross-user delete allowed'; END IF;
 BEGIN
  INSERT INTO public.transactions(user_id,category_id,amount,type) VALUES(current_setting('myfin.qa_a')::uuid,current_setting('myfin.qa_cat_b')::uuid,1,'expense');
 EXCEPTION WHEN insufficient_privilege THEN blocked:=true;
 END;
 IF NOT blocked THEN RAISE EXCEPTION 'Foreign category reference allowed'; END IF;
 INSERT INTO public.transactions(user_id,category_id,amount,type,comment) VALUES(current_setting('myfin.qa_a')::uuid,current_setting('myfin.qa_cat_a')::uuid,2.5,'expense','QA own');
 UPDATE public.transactions SET amount=3.5 WHERE comment='QA own';
 IF (SELECT amount FROM public.transactions WHERE comment='QA own') <> 3.5 THEN RAISE EXCEPTION 'Own update failed'; END IF;
 DELETE FROM public.transactions WHERE comment='QA own';
 IF (SELECT total_expense FROM public.get_monthly_stats(current_setting('myfin.qa_b')::uuid,extract(year FROM current_date)::int,extract(month FROM current_date)::int)) <> 0 THEN RAISE EXCEPTION 'Stats RPC leaks other user'; END IF;
 IF has_function_privilege('authenticated','public.create_profile_for_new_user()','EXECUTE') THEN RAISE EXCEPTION 'Internal function exposed'; END IF;
END;
$qa$;
RESET ROLE;
SET LOCAL ROLE anon;
DO $anon_qa$
DECLARE blocked boolean:=false;
BEGIN
 BEGIN PERFORM 1 FROM public.transactions LIMIT 1; EXCEPTION WHEN insufficient_privilege THEN blocked:=true; END;
 IF NOT blocked THEN RAISE EXCEPTION 'Anonymous table access allowed'; END IF;
 IF has_function_privilege('anon','public.create_profile_for_new_user()','EXECUTE') THEN RAISE EXCEPTION 'Anonymous function exposed'; END IF;
END;
$anon_qa$;
RESET ROLE;
ROLLBACK;
SELECT 'PASS: signup trigger, own CRUD, cross-user isolation, category ownership, statistics RPC, anonymous denial; QA data rolled back' AS verification;
