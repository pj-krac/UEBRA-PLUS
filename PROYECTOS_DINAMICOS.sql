begin;
create table if not exists public.flexible_sumative_join_requests(project_id uuid not null references public.flexible_sumative_projects(id) on delete cascade, asignatura text not null, clave text not null, actor_id uuid not null, primary key(project_id,clave));
alter table public.flexible_sumative_join_requests enable row level security;
revoke all on public.flexible_sumative_join_requests from public,anon,authenticated;
create or replace function public.uebra_project_dynamic(p_course_id uuid,p_trimestre smallint,p_asignatura text,p_action text,p_project_id uuid default null,p_subject text default null,p_anio text default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare y text; adm boolean; g public.flexible_sumative_projects%rowtype; k text; s text; coordinator boolean; locked boolean; outdata jsonb;
begin
 select coalesce(rol::text='ADMIN',false) into adm from public.profiles where id=auth.uid() and activo;
 if not found then raise exception 'Acceso no autorizado'; end if;
 if not adm and (not coalesce(public.can_manage_grade_assignment(p_course_id,p_asignatura),false) or not coalesce(public.subject_participates_project(p_course_id,p_asignatura),false)) then raise exception 'Acceso no autorizado'; end if;
 select anio_lectivo into y from public.institution_settings where id=1;
 if y is null or p_trimestre is null or p_trimestre not between 1 and 3 or (p_anio is not null and p_anio<>y) then raise exception 'Solo se permite gestionar el año lectivo vigente'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_course_id::text||y||p_trimestre::text,0));
 select exists(select 1 from public.flexible_sumative_activation where course_id=p_course_id and trimestre=p_trimestre) into locked;
 if p_action='list' then
 return jsonb_build_object('locked',locked,'projects',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'members',(select jsonb_agg(jsonb_build_object('name',m.asignatura,'accepted',m.aceptado)) from public.flexible_sumative_members m where m.project_id=p.id),'coordinator',coalesce((select m.asignatura from public.flexible_sumative_members m where m.project_id=p.id and m.aceptado order by (public.normalizar_asignatura(m.asignatura)=public.normalizar_asignatura(p.invitante_asignatura)) desc nulls last,m.asignatura limit 1),''),'requests',coalesce((select jsonb_agg(r.asignatura) from public.flexible_sumative_join_requests r where r.project_id=p.id),'[]'::jsonb))) from public.flexible_sumative_projects p where p.course_id=p_course_id and p.anio_lectivo=y and p.trimestre=p_trimestre),'[]'::jsonb));
 end if;
 if locked then raise exception 'Período activado: no se permiten cambios sin revisar el cálculo existente'; end if;
 if p_action='reset_all' then
 if not adm then raise exception 'Solo administración'; end if;
 for g in select * from public.flexible_sumative_projects where course_id=p_course_id and anio_lectivo=y and trimestre=p_trimestre loop
 insert into public.flexible_sumative_invitation_events(project_id,event_type,actor_id,configuracion_anterior) values(g.id,'RESET_ADMIN',auth.uid(),jsonb_build_object('proyecto',to_jsonb(g),'participantes',(select jsonb_agg(to_jsonb(m)) from public.flexible_sumative_members m where m.project_id=g.id)));
 delete from public.flexible_sumative_members where project_id=g.id; delete from public.flexible_sumative_projects where id=g.id;
 end loop; return '{}'::jsonb; end if;
 select * into g from public.flexible_sumative_projects where id=p_project_id and course_id=p_course_id and anio_lectivo=y and trimestre=p_trimestre for update;
 if not found then raise exception 'Proyecto inexistente'; end if;
 select coalesce(public.normalizar_asignatura(m.asignatura)=public.normalizar_asignatura(p_asignatura),false) into coordinator from public.flexible_sumative_members m where m.project_id=g.id and m.aceptado order by (public.normalizar_asignatura(m.asignatura)=public.normalizar_asignatura(g.invitante_asignatura)) desc nulls last,m.asignatura limit 1;
 if p_action in ('reset','invite','approve','reject','remove') and not (adm or coalesce(coordinator,false)) then raise exception 'Solo coordinación o administración'; end if;
 if p_action in ('reset','remove') and not adm then raise exception 'Solo administración'; end if;
 s:=case when p_action in ('request','cancel') then p_asignatura else p_subject end; k:=public.normalizar_asignatura(s);
 insert into public.flexible_sumative_invitation_events(project_id,event_type,actor_id,configuracion_anterior) values(g.id,upper(p_action),auth.uid(),jsonb_build_object('proyecto',to_jsonb(g),'participantes',(select jsonb_agg(to_jsonb(m)) from public.flexible_sumative_members m where m.project_id=g.id)));
 if p_action='reset' then delete from public.flexible_sumative_members where project_id=g.id; delete from public.flexible_sumative_projects where id=g.id;
 elsif p_action in ('cancel','reject') then delete from public.flexible_sumative_join_requests where project_id=g.id and clave=k;
 elsif p_action='remove' then
 delete from public.flexible_sumative_members where project_id=g.id and public.normalizar_asignatura(asignatura)=k;
 if not exists(select 1 from public.flexible_sumative_members where project_id=g.id and aceptado) then delete from public.flexible_sumative_members where project_id=g.id; delete from public.flexible_sumative_projects where id=g.id; end if;
 elsif p_action in ('request','invite','approve') then
 if not coalesce(public.subject_participates_project(p_course_id,s),false) or not exists(select 1 from public.schedules where course_id=p_course_id and activo and public.normalizar_asignatura(asignatura)=k) then raise exception 'Asignatura inválida'; end if;
 if exists(select 1 from public.flexible_sumative_members where course_id=p_course_id and anio_lectivo=y and trimestre=p_trimestre and public.normalizar_asignatura(asignatura)=k) then raise exception 'La asignatura ya tiene proyecto o invitación'; end if;
 if p_action='request' then insert into public.flexible_sumative_join_requests values(g.id,s,k,auth.uid()) on conflict do nothing;
 else
 if p_action='approve' and not exists(select 1 from public.flexible_sumative_join_requests where project_id=g.id and clave=k) then raise exception 'Solicitud inexistente'; end if;
 insert into public.flexible_sumative_members(project_id,course_id,anio_lectivo,trimestre,asignatura,aceptado) values(g.id,p_course_id,y,p_trimestre,s,p_action='approve');
 delete from public.flexible_sumative_join_requests r using public.flexible_sumative_projects p where r.project_id=p.id and p.course_id=p_course_id and p.anio_lectivo=y and p.trimestre=p_trimestre and r.clave=k;
 end if;
 else raise exception 'Acción inválida'; end if;
 update public.flexible_sumative_projects set confirmado=coalesce((select bool_and(aceptado) from public.flexible_sumative_members where project_id=g.id),false) where id=g.id;
 return '{}'::jsonb;
end; $$;
revoke all on function public.uebra_project_dynamic(uuid,smallint,text,text,uuid,text,text) from public,anon;
grant execute on function public.uebra_project_dynamic(uuid,smallint,text,text,uuid,text,text) to authenticated;
commit;
