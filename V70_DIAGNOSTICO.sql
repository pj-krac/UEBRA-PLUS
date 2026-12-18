-- Ejecutar primero. Solo lectura, no requiere instalar V70.
SELECT
 (SELECT anio_lectivo FROM public.institution_settings WHERE id=1) AS anio_lectivo,
 to_regclass('public.v60_grade_period_locks') IS NOT NULL AS motor_v60,
 to_regclass('public.v68_course_locks') IS NOT NULL AS excepciones_v68,
 to_regprocedure('public.v68_status(uuid)') IS NOT NULL AS consulta_cierre_v68,
 to_regprocedure('public.is_course_tutor(uuid)') IS NOT NULL AS control_tutoria,
 to_regclass('public.student_enrollments') IS NOT NULL AS matriculas,
 to_regclass('public.socioemotional_evaluations') IS NOT NULL AS registro_acompanamiento,
 to_regprocedure('public.socioemotional_skills_list()') IS NOT NULL AS habilidades_acompanamiento,
 to_regclass('public.v70_qualitative') IS NOT NULL AS v70_instalado;
SELECT nombre AS grado,jornada,count(*) AS cursos_activos FROM public.courses
WHERE activo IS TRUE AND upper(trim(nombre)) IN ('INICIAL I','INICIAL II','PRIMERO EGB','PREPARATORIA')
GROUP BY nombre,jornada ORDER BY nombre,jornada;
