-- Ejecutar tras V70_CUALITATIVO.sql. No cambia datos.
SELECT nivel,count(DISTINCT grupo) AS bloques,count(*) AS destrezas
FROM public.v70_curriculum GROUP BY nivel ORDER BY nivel;
SELECT relname AS tabla,relrowsecurity AS rls,
 has_table_privilege('authenticated',c.oid,'INSERT') AS escritura_directa,
 has_table_privilege('authenticated',c.oid,'SELECT') AS lectura_directa
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relname IN ('v70_curriculum','v70_qualitative','v70_history','v70_certificates')
ORDER BY c.relname;
SELECT count(*) AS registros_cualitativos FROM public.v70_qualitative;
