BEGIN;
CREATE OR REPLACE FUNCTION public.uebra_v59_detail(p_course_id uuid,p_asignatura text,p_trimestre smallint)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO public AS $$
DECLARE result jsonb; optional_subject boolean;
BEGIN
 IF public.is_grade_admin() IS NOT TRUE THEN RAISE EXCEPTION 'Sin permisos'; END IF;
 IF p_trimestre IS NULL OR p_trimestre NOT BETWEEN 1 AND 3 THEN RAISE EXCEPTION 'Trimestre inválido'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.schedules s WHERE s.course_id=p_course_id AND s.activo AND public.normalizar_asignatura(s.asignatura)=public.normalizar_asignatura(p_asignatura) AND public.subject_participates_global_average(p_course_id,s.asignatura)) THEN RAISE EXCEPTION 'Asignatura no disponible'; END IF;
 optional_subject:=public.is_third_bgu_optional(p_course_id,p_asignatura);
 WITH items AS MATERIALIZED (SELECT gi.id,gi.nombre,gi.tipo,gi.fecha FROM public.grade_items gi WHERE gi.course_id=p_course_id AND gi.trimestre=p_trimestre AND gi.activo AND lower(trim(gi.asignatura))=lower(trim(p_asignatura))),
 roster AS MATERIALIZED (SELECT st.id FROM public.students st WHERE st.course_id=p_course_id AND st.estado='ACTIVO'),
 grades AS (SELECT sg.student_id,sg.grade_item_id,sg.nota,CASE WHEN sg.nota IS NOT NULL THEN public.calcular_nota_definitiva(sg.id) END AS efectiva FROM public.student_grades sg JOIN items i ON i.id=sg.grade_item_id JOIN roster r ON r.id=sg.student_id),
 components AS (SELECT r.id,public.formative_average(r.id,p_course_id,p_asignatura,p_trimestre) AS formativa,CASE WHEN NOT optional_subject AND public.subject_participates_project(p_course_id,p_asignatura) THEN public.subject_summative_grade(r.id,p_course_id,p_asignatura,p_trimestre) END AS sumativa,public.subject_trimester_grade(r.id,p_course_id,p_asignatura,p_trimestre) AS total,(SELECT pg.nota_aporte FROM public.project_grades pg WHERE pg.course_id=p_course_id AND pg.student_id=r.id AND pg.trimestre=p_trimestre AND lower(trim(pg.asignatura))=lower(trim(p_asignatura))) AS aporte_propio FROM roster r)
 SELECT jsonb_build_object('optional',optional_subject,'items',COALESCE((SELECT jsonb_agg(to_jsonb(i) ORDER BY i.fecha,i.id) FROM items i),'[]'::jsonb),'grades',COALESCE((SELECT jsonb_agg(to_jsonb(g)) FROM grades g),'[]'::jsonb),'components',COALESCE((SELECT jsonb_agg(to_jsonb(c)) FROM components c),'[]'::jsonb)) INTO result;
 RETURN result;
END; $$;
REVOKE ALL ON FUNCTION public.uebra_v59_detail(uuid,text,smallint) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.uebra_v59_detail(uuid,text,smallint) TO authenticated;
COMMIT;
NOTIFY pgrst,'reload schema';
SELECT to_regprocedure('public.uebra_v59_detail(uuid,text,smallint)') AS funcion_instalada;
