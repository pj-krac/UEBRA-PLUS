-- V69: diagnóstico agregado, sin datos identificativos ni modificaciones.
BEGIN TRANSACTION READ ONLY;
WITH documentos AS (
 SELECT 'FICHAS' AS origen, trim(coalesce(representante_cedula,'')) AS doc
 FROM public.student_enrollment_data WHERE anio_lectivo='2026-2027'
 UNION ALL
 SELECT 'FAMILIAS', trim(coalesce(documento,'')) FROM public.family_members
), candidatos AS (
 SELECT origen, doc, CASE WHEN doc ~ '^[0-9]{9}$' THEN '0'||doc WHEN doc ~ '^[0-9]{10}$' THEN doc END AS candidato
 FROM documentos
), verificados AS (
 SELECT *, CASE WHEN candidato IS NOT NULL THEN
 substring(candidato,1,2)::int BETWEEN 1 AND 24
 AND substring(candidato,3,1)::int < 6
 AND (10-(SELECT sum(CASE WHEN v>9 THEN v-9 ELSE v END) FROM (SELECT substring(candidato,i,1)::int * CASE WHEN i%2=1 THEN 2 ELSE 1 END AS v FROM generate_series(1,9) AS g(i)) s)%10)%10=right(candidato,1)::int
 ELSE false END AS checksum_ok FROM candidatos
)
SELECT origen, count(*) AS total,
 count(*) FILTER (WHERE doc='') AS vacios,
 count(*) FILTER (WHERE doc ~ '^[0-9]{10}$') AS diez_digitos,
 count(*) FILTER (WHERE doc ~ '^[0-9]{10}$' AND checksum_ok) AS diez_con_verificacion,
 count(*) FILTER (WHERE doc ~ '^[0-9]{9}$') AS nueve_digitos,
 count(*) FILTER (WHERE doc ~ '^[0-9]{9}$' AND checksum_ok) AS posibles_ceros,
 count(*) FILTER (WHERE doc<>'' AND candidato IS NULL) AS otros_formatos
FROM verificados GROUP BY origen ORDER BY origen;

-- Cobertura de vínculos: no revela identidades ni permite modificar accesos.
WITH matriculados AS (
 SELECT DISTINCT student_id FROM public.student_enrollments
 WHERE anio_lectivo='2026-2027' AND estado='ACTIVO'
), cobertura AS (
 SELECT m.student_id,
 EXISTS (SELECT 1 FROM public.student_enrollment_data d WHERE d.student_id=m.student_id AND d.anio_lectivo='2026-2027') AS ficha,
 EXISTS (SELECT 1 FROM public.student_family sf JOIN public.family_members fm ON fm.id=sf.family_member_id WHERE sf.student_id=m.student_id AND sf.activo AND fm.activo AND sf.es_representante) AS representante_activo
 FROM matriculados m
)
SELECT count(*) AS estudiantes_activos,
 count(*) FILTER (WHERE NOT ficha) AS sin_ficha,
 count(*) FILTER (WHERE NOT representante_activo) AS sin_representante_activo
FROM cobertura;
ROLLBACK;
