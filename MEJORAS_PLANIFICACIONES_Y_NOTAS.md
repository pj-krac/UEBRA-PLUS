# Mejoras UEBRA+ — Planificaciones y calificaciones

## 1. Retroalimentación de planificaciones devueltas
- En las tarjetas docentes con estado `DEVUELTA_DOCENTE` aparece el botón **Ver rúbrica y observaciones**.
- La vista consulta `planning_review_for_planning` y `planning_review_detail`, las mismas RPC que ya utiliza el módulo de revisión de área.
- Presenta los criterios por dimensión, resultado, descriptor de cumplimiento, descriptor de no cumplimiento, observación específica y retroalimentación general.
- Los criterios `NO_CUMPLE` se destacan para que el docente identifique qué debe corregir.
- La vista es de solo lectura; el docente corrige y vuelve a subir una nueva versión con el flujo existente.

## 2. Desglose de calificaciones 70/30
- En el panel de proyecto sumativo se identifican por separado la evaluación formativa (70 %) y la evaluación sumativa (30 %).
- Se muestran las notas base sobre 10, el aporte ponderado sobre 7 y sobre 3, y el total trimestral sobre 10.
- En el Excel de asignaturas regulares se incorporan, para cada trimestre, las columnas de nota formativa, aporte del 70 %, nota sumativa, aporte del 30 % y total trimestral.
- Se conserva el flujo de asignaturas especiales y el tratamiento de las asignaturas optativas de Tercero BGU (100 %), sin aplicarles el desglose 70/30.
- El Excel conserva PAL y las hojas de detalle de insumos existentes.

## Requisitos y comprobaciones al publicar
- Las mejoras utilizan las RPC ya invocadas por la aplicación: `planning_review_for_planning`, `planning_review_detail`, `project_subject_roster`, `subject_trimester_grade` y `annual_subject_grade`.
- El acceso docente a `planning_review_for_planning` y `planning_review_detail` debe estar permitido por las funciones/políticas actuales. Si Supabase devuelve un error de autorización al abrir la rúbrica, será necesario revisar las definiciones SQL/RLS de esas dos RPC; dichas definiciones no están incluidas en el ZIP de código recibido.
- Después de publicar, probar: una planificación devuelta por Director de Área; una asignatura con proyecto disciplinar; una asignatura con proyecto interdisciplinar; una asignatura sin participación en proyecto; y una asignatura optativa de Tercero BGU.
- El desglose del Excel se obtiene de los mismos datos que ya consume la pantalla de proyecto (`project_subject_roster`). Si la RPC indica que la asignatura no participa, el Excel conserva las columnas del desglose y deja esos componentes vacíos, sin inventar notas.
