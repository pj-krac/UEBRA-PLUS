-- UEBRA+ V70.1 · Instalación aditiva. Ejecutar como propietario en SQL Editor.
-- No cambia las tablas ni los registros académicos anteriores.
BEGIN;
DO $$
BEGIN
  IF to_regclass('public.v60_grade_period_locks') IS NULL OR to_regclass('public.v68_course_locks') IS NULL
    OR to_regprocedure('public.is_course_tutor(uuid)') IS NULL OR to_regprocedure('public.v68_status(uuid)') IS NULL
    OR to_regclass('public.socioemotional_evaluations') IS NULL OR to_regprocedure('public.socioemotional_skills_list()') IS NULL
    THEN RAISE EXCEPTION 'Faltan dependencias V60/V68 o tutoría; no se instaló V70. Consulte LEEME.'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.institution_settings WHERE id=1 AND anio_lectivo='2026-2027')
    THEN RAISE EXCEPTION 'El catálogo V70 corresponde a 2026-2027.'; END IF;
END $$;
CREATE TABLE IF NOT EXISTS public.v70_curriculum(
 nivel smallint NOT NULL CHECK(nivel BETWEEN 1 AND 3), grupo smallint NOT NULL CHECK(grupo BETWEEN 1 AND 9),
 indicador smallint NOT NULL CHECK(indicador>0), area text NOT NULL, ambito text NOT NULL, descripcion text NOT NULL,
 PRIMARY KEY(nivel,grupo,indicador)
);
CREATE TABLE IF NOT EXISTS public.v70_qualitative(
 anio_lectivo text NOT NULL, course_id uuid NOT NULL REFERENCES public.courses(id), student_id uuid NOT NULL REFERENCES public.students(id),
 trimestre smallint NOT NULL CHECK(trimestre BETWEEN 1 AND 3), grupo smallint NOT NULL CHECK(grupo BETWEEN 0 AND 9),
 notas jsonb NOT NULL DEFAULT '{}'::jsonb CHECK(jsonb_typeof(notas)='object'),
 resumen text CHECK(resumen IN ('A+','A-','B+','B-','C+','C-','D+','D-','E+','E-')),
 anual text CHECK(anual IN ('A+','A-','B+','B-','C+','C-','D+','D-','E+','E-')),
 recomendacion text CHECK(length(recomendacion)<=1500),
 revision bigint NOT NULL DEFAULT 1, actualizado_en timestamptz NOT NULL DEFAULT now(), usuario_id uuid NOT NULL,
 PRIMARY KEY(anio_lectivo,course_id,student_id,trimestre,grupo)
);
CREATE TABLE IF NOT EXISTS public.v70_history(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, anterior jsonb, nuevo jsonb NOT NULL,
 usuario_id uuid NOT NULL, registrado_en timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.v70_certificates(
 folio uuid PRIMARY KEY DEFAULT gen_random_uuid(), anio_lectivo text NOT NULL, course_id uuid NOT NULL REFERENCES public.courses(id),
 student_id uuid NOT NULL REFERENCES public.students(id), fecha date NOT NULL, aprobado_por uuid NOT NULL,
 emitido_en timestamptz NOT NULL DEFAULT now(), nombre text NOT NULL, documento text, grado text NOT NULL, jornada text NOT NULL,
 UNIQUE(anio_lectivo,course_id,student_id)
);
ALTER TABLE public.v70_curriculum ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.v70_qualitative ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.v70_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.v70_certificates ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.v70_curriculum,public.v70_qualitative,public.v70_history,public.v70_certificates FROM PUBLIC,anon,authenticated;
REVOKE ALL ON SEQUENCE public.v70_history_id_seq FROM PUBLIC,anon,authenticated;
INSERT INTO public.v70_curriculum(nivel,grupo,indicador,area,ambito,descripcion) VALUES
(1,1,1,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.2.7. Elige entre dos opciones sencillas relacionadas con la alimentación, los juegos o la vestimenta cuando se le brinda apoyo.'),
(1,1,2,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.4.16. Expresa acciones de cortesía y colaboración durante la interacción con otras personas.'),
(1,1,3,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.5.19. Expresa respeto por las actividades que realizan las personas de su familia, escuela y comunidad durante el juego y las actividades cotidianas.'),
(1,1,4,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.1.2. Expresa sus datos personales: nombre, edad y reconoce a familiares cercanos en situaciones cotidianas.'),
(1,1,5,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.1.3. Representa a su familia en sus diálogos, juegos, dibujos o dramatizaciones, reconociendo que forma parte de ella.'),
(1,1,6,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.1.4. Expresa emociones y gustos mediante gestos, palabras o diferentes formas de expresión en situaciones cotidianas.'),
(1,1,7,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.2.8. Realiza acciones de cuidado personal como vestirse, desvestirse e ir al baño con apoyo progresivo de un adulto.'),
(1,1,8,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.4.13. Reconoce normas básicas de convivencia en distintos espacios.'),
(1,1,9,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.4.14. Participa en juegos y actividades grupales respetando reglas y acuerdos.'),
(1,1,10,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.5.17. Reconoce profesiones y oficios de las personas de su entorno familiar.'),
(1,1,11,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.5.18. Identifica algunas instituciones de la comunidad y los servicios que brindan.'),
(1,1,12,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.1.1. Identifica algunas características físicas propias mediante la observación, el juego y la interacción con otras personas.'),
(1,1,13,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.1.5. Participa con seguridad en actividades cotidianas, mostrando aceptación de sí mismo e iniciando relaciones respetuosas con otras personas.'),
(1,1,14,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.3.11. Participa en acciones básicas de autocuidado al responder a las orientaciones del adulto en situaciones cotidianas.'),
(1,1,15,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.6.20. Participa en actividades cotidianas siguiendo normas sencillas de convivencia con acompañamiento del adulto.'),
(1,1,16,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.2.6. Participa en rutinas de higiene, alimentación y orden con acompañamiento del adulto.'),
(1,1,17,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.3.12. Reconoce a las personas adultas a quienes puede acudir cuando necesita ayuda en el hogar o la escuela.'),
(1,1,18,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.6.21. Reconoce algunas señales de tránsito básicas como el pare, el semáforo y el paso peatonal en actividades lúdicas o situaciones cotidianas.'),
(1,1,19,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.3.9. Reconoce algunas situaciones que pueden representar peligro en el hogar y la escuela con apoyo del adulto.'),
(1,1,20,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.4.15. Reconoce que las personas son diferentes y participa respetuosamente en actividades con sus compañeros.'),
(1,1,21,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.3.10. Sigue instrucciones sencillas relacionadas con su seguridad durante las actividades cotidianas y el juego.'),
(1,2,1,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.14.15. Agrupa objetos del entorno considerando un atributo visible, como el color, la forma o el tamaño en situaciones cotidianas.'),
(1,2,2,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.11.07. Colabora en la separación de algunos materiales para reutilizarlos durante actividades de juego.'),
(1,2,3,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.14.16. Establece relaciones de cantidad mediante correspondencia y conteo secuencial del 1 al 10, y relación numeral-cantidad hasta el 5.'),
(1,2,4,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.13.1. Explora objetos utilizando nociones espaciales sencillas en relación con su cuerpo y otros objetos.'),
(1,2,5,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.12.11. Reproduce patrones sencillos utilizando objetos, sonidos o movimientos con apoyo del adulto.'),
(1,2,6,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.7.23. Participa en actividades tradicionales de su entorno.'),
(1,2,7,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.9.26. Relaciona las emociones básicas de alegría, tristeza, ira y miedo con eventos cotidianos.'),
(1,2,8,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.9.27. Expresa emociones (alegría, tristeza, ira y miedo) en diferentes contextos.'),
(1,2,9,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.10.04. Explora elementos del entorno mediante los sentidos.'),
(1,2,10,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.10.2. Identifica algunas características observables de animales, plantas y elementos del entorno.'),
(1,2,11,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.14.19. Intenta nuevamente una actividad con el apoyo y la motivación del adulto cuando encuentra dificultades.'),
(1,2,12,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.10.3. Observa cambios sencillos en el crecimiento de plantas y animales mediante experiencias cotidianas con acompañamiento del adulto.'),
(1,2,13,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.8.2. Participa en acciones sencillas para cuidar los espacios, materiales y elementos de su entorno con acompañamiento del adulto.'),
(1,2,14,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.9.29. Participa en acciones sencillas para tranquilizarse o buscar ayuda cuando experimenta emociones intensas con acompañamiento del adulto.'),
(1,2,15,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.9.28. Participa en actividades cotidianas siguiendo normas sencillas de convivencia con apoyo del adulto.'),
(1,2,16,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.11.06. Participa en actividades sencillas para cuidar el agua.'),
(1,2,17,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.8.1. Reconoce algunos elementos representativos de su escuela, comunidad o país en actividades cotidianas.'),
(1,2,18,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.12.10. Reconoce diferencias entre el día y la noche a partir de experiencias de la vida cotidiana.'),
(1,2,19,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.13.2. Reconoce diferencias sencillas de tamaño y cantidad entre objetos y personas.'),
(1,2,20,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.12.09. Reconoce el orden de algunas actividades de su rutina diaria utilizando expresiones como primero y después, con acompañamiento del adulto.'),
(1,2,21,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.14.17. Reconoce la moneda de 1 dólar.'),
(1,2,22,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.11.05. Reconoce medios de transporte de su entorno.'),
(1,2,23,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.12.08. Reconoce patrones sencillos con objetos, sonidos o movimientos de situaciones cotidianas.'),
(1,2,24,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.10.1. Reconoce seres vivos y elementos no vivos de su entorno.'),
(1,2,25,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.14.18. Reconoce situaciones sencillas relacionadas con lo que necesita y lo que le gusta durante actividades cotidianas.'),
(1,2,26,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','Ref. I.CI.0.7.22. Reconoce tradiciones y prácticas socioculturales presentes en su familia y en la escuela.'),
(1,3,1,'CURRÍCULO INTEGRADOR','Expresión y comunicación','Ref. I.CI.0.25.38. Mantiene el equilibrio dinámico.'),
(1,3,2,'CURRÍCULO INTEGRADOR','Expresión y comunicación','Ref. I.CI.0.26.47. Muestra autonomía progresiva y seguridad en movimientos con ambos lados del cuerpo.'),
(1,3,3,'CURRÍCULO INTEGRADOR','Expresión y comunicación','Ref. I.CI.0.24.31. Nombra las partes principales del cuerpo en sí mismo y en otros.'),
(1,3,4,'CURRÍCULO INTEGRADOR','Expresión y comunicación','Ref. I.CI.0.17.10. Ordena dos o tres imágenes para representar la secuencia de un cuento con apoyo del adulto.'),
(1,3,5,'CURRÍCULO INTEGRADOR','Expresión y comunicación','Ref. I.CI.0.16.05. Participa con interés en la escucha de cuentos, canciones, poemas y textos cortos.'),
(1,3,6,'CURRÍCULO INTEGRADOR','Expresión y comunicación','Ref. I.CI.0.18.11. Participa en actividades gráficas utilizando dibujos, trazos y marcas con intención comunicativa.'),
(1,3,7,'CURRÍCULO INTEGRADOR','Expresión y comunicación','Ref. I.CI.0.15.2. Participa en canciones, rimas, rondas y poemas cortos, repitiendo palabras o frases con interés.'),
(1,3,8,'CURRÍCULO INTEGRADOR','Expresión y comunicación','Ref. I.CI.0.19.14. Participa en juegos orales con canciones, sonidos, rimas y repeticiones de palabras.'),
(1,3,9,'CURRÍCULO INTEGRADOR','Expresión y comunicación','Ref. I.CI.0.21.19. Participa en juegos sencillos.'),
(1,3,10,'CURRÍCULO INTEGRADOR','Expresión y comunicación','Ref. I.CI.0.25.37. Realiza movimientos de locomoción y desplazamiento.'),
(1,3,11,'CURRÍCULO INTEGRADOR','Expresión y comunicación','Ref. I.CI.0.19.15. Realiza movimientos sencillos de labios, lengua y mejillas durante juegos y canciones.'),
(1,3,12,'CURRÍCULO INTEGRADOR','Expresión y comunicación','Ref. I.CI.0.20.18. Realiza trazos intencionados explicando verbalmente la idea que elaboró.'),
(1,3,13,'CURRÍCULO INTEGRADOR','Expresión y comunicación','Ref. I.CI.0.24.32. Representa la figura humana en producciones gráficas (trazos globales) o corporales.'),
(1,3,14,'CURRÍCULO INTEGRADOR','Expresión y comunicación','Ref. I.CI.0.15.01. Responde a preguntas sencillas sobre imágenes u objetos.'),
(1,3,15,'CURRÍCULO INTEGRADOR','Expresión y comunicación','Ref. I.CI.0.23.27. Sigue un ritmo simple con palmas o pies.'),
(2,1,1,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.1.1. Reconoce sus características físicas y las de las personas de su entorno.'),
(2,1,2,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.1.2. Expresa sus datos personales: nombres completos, edad, nombres de sus padres y lugar donde vive en situaciones cotidianas.'),
(2,1,3,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.1.3. Representa a su familia en sus diálogos, juegos, dibujos o dramatizaciones y que forma parte de ella.'),
(2,1,4,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.1.4. Expresa sus emociones, gustos y sentimientos de manera verbal y no verbal en situaciones cotidianas.'),
(2,1,5,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.1.5. Muestra aceptación de sí mismo y actitudes de respeto hacia los demás.'),
(2,1,6,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.2.6. Practica hábitos de higiene, alimentación y orden con progresiva autonomía.'),
(2,1,7,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.2.7. Selecciona entre opciones en actividades cotidianas (alimentación, juegos, vestimenta) según sus preferencias.'),
(2,1,8,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.2.8. Realiza acciones de cuidado personal como vestirse, desvestirse e ir al baño con apoyo progresivo de un adulto.'),
(2,1,9,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.3.10. Aplica normas básicas de seguridad en actividades cotidianas del hogar, la escuela y el transporte.'),
(2,1,10,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.3.11. Demuestra actitudes de autocuidado de manera progresiva al seguir instrucciones en situaciones de peligro.'),
(2,1,11,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.3.12. Identifica situaciones que requieren pedir ayuda y los números de emergencia en contextos cotidianos.'),
(2,1,12,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.3.9. Reconoce situaciones de peligro en el entorno cercano: hogar, escuela y calle.'),
(2,1,13,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.4.13. Reconoce normas básicas de convivencia en distintos espacios.'),
(2,1,14,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.4.14. Participa en juegos y actividades grupales respetando reglas y acuerdos.'),
(2,1,15,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.4.15. Respeta diferencias individuales entre sus compañeros en actividades cotidianas.'),
(2,1,16,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.4.16. Demuestra cortesía, solidaridad y comunicación asertiva al interactuar con sus pares y adultos de su entorno.'),
(2,1,17,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.5.17. Reconoce profesiones y oficios de las personas de su entorno familiar.'),
(2,1,18,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.5.18. Identifica algunas instituciones de la comunidad y los servicios que brindan.'),
(2,1,19,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.5.19. Reconoce la importancia del trabajo de las personas en su familia y comunidad.'),
(2,1,20,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.6.20. Aplica normas básicas de convivencia en la familia, el aula y comunidad en actividades lúdicas o cotidianas.'),
(2,1,21,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.6.21. Reconoce señales de tránsito básicas en actividades lúdicas o situaciones cotidianas.'),
(2,2,1,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.10.01. Diferencia seres vivos y elementos no vivos de su entorno.'),
(2,2,2,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.10.02. Describe características observables de animales, plantas y elementos del entorno.'),
(2,2,3,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.10.03. Ordena secuencias sencillas del crecimiento de plantas y animales.'),
(2,2,4,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.11.05. Identifica medios de transporte que favorecen el cuidado del ambiente en situaciones cotidianas.'),
(2,2,5,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.11.06. Practica acciones sencillas del cuidado del agua, suelo y espacios naturales en actividades cotidianas.'),
(2,2,6,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.11.07. Participa en acciones sencillas de reducción, reutilización y clasificación de materiales.'),
(2,2,7,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.12.08. Identifica patrones y secuencias sencillas con objetos, sonidos y movimientos de situaciones cotidianas.'),
(2,2,8,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.12.09. Ordena secuencias de actividades cotidianas utilizando nociones temporales básicas.'),
(2,2,9,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.12.10. Reconoce las características del día, tarde y noche en situaciones de la vida cotidiana.'),
(2,2,10,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.12.11. Construye patrones utilizando objetos del entorno, sonidos y movimientos.'),
(2,2,11,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.12.12. Relaciona actividades cotidianas con referencias temporales como días de la semana.'),
(2,2,12,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.13.13. Ubica objetos utilizando nociones espaciales en relación con su cuerpo y otros objetos.'),
(2,2,13,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.13.14. Compara relaciones de tamaño, cantidad y medida en objetos y atributos físicos de las personas.'),
(2,2,14,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.14.15. Clasifica objetos del entorno según atributos (como textura, forma, tamaño y color) en situaciones cotidianas.'),
(2,2,15,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.14.16. Establece relaciones de cantidad mediante correspondencia y conteo secuencial del 1 al 15, y relación numeral-cantidad hasta el 10.'),
(2,2,16,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.14.17. Identifica la moneda y billete de 1 dólar.'),
(2,2,17,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.14.18. Diferencia entre deseos y necesidades.'),
(2,2,18,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.14.19. Intenta nuevamente resolver una actividad después de cometer un error.'),
(2,2,19,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.7.22. Reconoce tradiciones y prácticas socioculturales de su localidad.'),
(2,2,20,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.7.23. Participa en actividades tradicionales de su entorno.'),
(2,2,21,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.8.24. Reconoce símbolos nacionales y elementos representativos de su comunidad y país en actividades cotidianas.'),
(2,2,22,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.8.25. Participa en actividades del cuidado del entorno mostrando respeto hacia los demás.'),
(2,2,23,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.9.26. Relaciona las emociones básicas de alegría, tristeza, ira y miedo con eventos cotidianos.'),
(2,2,24,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.9.27. Expresa emociones (alegría, tristeza, ira y miedo) en diferentes contextos.'),
(2,2,25,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.9.28. Respeta normas básicas de convivencia en actividades cotidianas.'),
(2,2,26,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.9.29. Aplica acciones sencillas para regular progresivamente sus emociones con acompañamiento del adulto.'),
(2,2,27,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.0.10.04. Explora elementos del entorno mediante los sentidos.'),
(2,3,1,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.22.25. Explora materiales y técnicas grafoplásticas.'),
(2,3,2,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.22.26. Muestra creatividad en actividades grafoplásticas.'),
(2,3,3,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.23.27. Ejecuta patrones rítmicos con el cuerpo, la voz y objetos.'),
(2,3,4,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.23.28. Reproduce sonidos onomatopéyicos en juegos y actividades lúdicas.'),
(2,3,5,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.23.29. Identifica sonidos naturales y artificiales del entorno.'),
(2,3,6,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.23.30. Sigue secuencias sonoras sencillas mediante movimientos corporales, voz u objetos.'),
(2,3,7,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.24.31. Nombra las partes principales del cuerpo y algunas articulaciones en sí mismo y en otros.'),
(2,3,8,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.24.32. Representa la figura humana en producciones gráficas o corporales.'),
(2,3,9,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.24.33. Utiliza el lado dominante con mano, ojo y pie.'),
(2,3,10,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.24.34. Valora positivamente su cuerpo y sus características personales.'),
(2,3,11,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.24.35. Muestra seguridad en actividades corporales.'),
(2,3,12,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.24.36. Explora su cuerpo mediante experiencias sensoriales.'),
(2,3,13,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.25.37. Ejecuta movimientos de locomoción y desplazamiento en diferentes ritmos, velocidades y superficies.'),
(2,3,14,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.25.38. Mantiene el equilibrio estático y dinámico en diferentes superficies.'),
(2,3,15,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.25.39. Controla la postura en desplazamientos y posiciones corporales.'),
(2,3,16,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.25.40. Controla la fuerza y el tono muscular en movimientos corporales.'),
(2,3,17,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.25.41. Coordina movimientos gruesos y finos del cuerpo y objetos.'),
(2,3,18,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.25.42. Expresa sentimientos y emociones a través del cuerpo y gestos.'),
(2,3,19,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.25.43. Practica desplazamientos seguros en diferentes entornos.'),
(2,3,20,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.26.44. Identifica las partes del cuerpo en relación con los lados derecho e izquierdo en sí mismo.'),
(2,3,21,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.26.45. Diferencia los lados derecho e izquierdo en movimientos del cuerpo.'),
(2,3,22,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.26.46. Coordina movimientos simétricos utilizando ambos lados del cuerpo.'),
(2,3,23,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.26.47. Muestra autonomía y seguridad en movimientos con ambos lados del cuerpo.'),
(2,3,24,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.27.48. Ubica su cuerpo utilizando nociones espaciales básicas (arriba/abajo, sobre/debajo, al lado, junto a, cerca/lejos).'),
(2,3,25,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.27.49. Se desplaza siguiendo consignas que implican nociones espaciales (entre, adelante/atrás, junto a, cerca/lejos).'),
(2,3,26,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.27.50. Realiza desplazamientos siguiendo diferentes distancias, direcciones, velocidades y secuencias temporales sencillas.'),
(2,3,27,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.0.27.51. Utiliza nociones temporales básicas (antes, después, hoy, mañana, primero, último) en actividades cotidianas y juegos.'),
(3,1,1,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.25.41. Coordina movimientos gruesos del cuerpo y con objetos.'),
(3,1,2,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.25.42. Expresa sentimientos y emociones a través del cuerpo y gestos.'),
(3,1,3,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.25.43. Practica desplazamientos seguros en diferentes entornos.'),
(3,1,4,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.26.46. Ejecuta acciones corporales y manipulativas coordinando ambos lados del cuerpo de forma simultánea.'),
(3,1,5,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.27.48. Ubica su cuerpo utilizando nociones espaciales básicas (arriba/abajo, sobre/debajo, al lado, junto a, cerca/lejos).'),
(3,1,6,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.27.49. Se desplaza siguiendo consignas que implican nociones espaciales (entre, adelante/atrás, junto a, cerca/lejos).'),
(3,1,7,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.27.50. Realiza desplazamientos siguiendo diferentes distancias, direcciones, velocidades y secuencias temporales sencillas.'),
(3,1,8,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.0.27.51. Utiliza nociones temporales básicas (antes, después, hoy, mañana, primero, último) en actividades cotidianas y juegos.'),
(3,1,9,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.1.3.2. Reconoce sus derechos y responsabilidades, diferenciando comportamientos positivos y negativos en su entorno.'),
(3,1,10,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.1.3.3. Resuelve conflictos mediante el diálogo, acuerdos simples, el uso de un lenguaje respetuoso, la empatía y la cooperación para favorecer la convivencia armónica.'),
(3,1,11,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.1.4.1. Reconoce la organización y dependencias de la vivienda y de la institución educativa, identificando la utilidad de los espacios.'),
(3,1,12,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.1.4.2. Reconoce la función de las entidades que brindan servicios básicos y de emergencia en su comunidad, valorando el trabajo de las personas que las integran.'),
(3,1,13,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.1.4.3. Cuida los espacios y recursos del hogar, la escuela y la comunidad mediante prácticas sencillas de ahorro y gestión de desechos.'),
(3,1,14,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.1.5.1. Reconoce la función de los medios de transporte en situaciones cotidianas.'),
(3,1,15,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.1.5.2. Reconoce los medios de transporte que contaminan y aquellos que contribuyen al cuidado del ambiente.'),
(3,1,16,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.1.5.3. Identifica las principales profesiones y oficios de su comunidad, reconociendo la importancia del trabajo para el bienestar colectivo.'),
(3,1,17,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.1.5.4. Aplica normas básicas de seguridad en situaciones de riesgo.'),
(3,1,18,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.1.5.5. Reconoce diferentes medios de comunicación y su utilidad en situaciones cotidianas.'),
(3,1,19,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.1.6.1. Identifica manifestaciones culturales de su comunidad y del Ecuador, como la música, la comida, las festividades y las tradiciones.'),
(3,1,20,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.1.6.2. Participa en actividades culturales y cívicas de su entorno, demostrando respeto por la diversidad cultural, los símbolos patrios y el sentido de pertenencia de su comunidad y país.'),
(3,1,21,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.1.7.1. Diferencia entre necesidades y deseos al participar en actividades lúdicas de simulación.'),
(3,1,22,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.1.7.2. Participa en experiencias de ahorro simbólico con responsabilidad en el cuidado de sus recursos.'),
(3,1,23,'CURRÍCULO INTEGRADOR','Personal, social y cultural','I.CI.1.7.3. Relaciona el dinero con el trabajo mediante actividades de intercambio o trueque, demostrando actitudes de solidaridad y colaboración en situaciones cotidianas.'),
(3,1,24,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.25.38. Mantiene el equilibrio dinámico.'),
(3,1,25,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.26.47. Muestra autonomía progresiva y seguridad en movimientos con ambos lados del cuerpo.'),
(3,1,26,'CURRÍCULO INTEGRADOR','Personal, social y cultural','Ref. I.CI.0.25.37. Realiza movimientos de locomoción y desplazamiento.'),
(3,2,1,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.10.1. Clasifica objetos de su entorno según propiedades físicas y el tipo de material del que están elaborados.'),
(3,2,2,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.10.2. Experimenta cambios en objetos y materiales producidos por la fuerza, el agua, la luz y el calor, relacionándolos con situaciones cotidianas.'),
(3,2,3,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.10.3. Comunica oral y gráficamente sus observaciones y resultados de la experimentación, demostrando curiosidad e interés por la exploración y el aprendizaje.'),
(3,2,4,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.11.1. Identifica diferentes fuentes de luz mediante la observación de su entorno inmediato.'),
(3,2,5,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.11.2. Distingue sonidos y ruidos presentes en su entorno inmediato.'),
(3,2,6,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.11.3. Identifica situaciones en las que la luz intensa o el ruido excesivo pueden afectar su salud y practica medidas de autocuidado, como alejarse de ruidos fuertes o proteger los ojos de luces brillantes.'),
(3,2,7,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.12.1. Describe las características de los elementos naturales y construidos que forman parte del paisaje local.'),
(3,2,8,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.12.2. Reconoce las características y cambios del tiempo atmosférico y sus efectos en los seres vivos.'),
(3,2,9,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.12.3. Identifica situaciones de contaminación y espacios no sostenibles en su localidad, participando en acciones simples de cuidado del paisaje y del ambiente.'),
(3,2,10,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.13.1. Clasifica objetos de su entorno según su color, tamaño, longitud, textura y forma en situaciones cotidianas.'),
(3,2,11,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.13.2. Describe la ubicación de objetos del entorno utilizando nociones espaciales básicas.'),
(3,2,12,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.13.3. Construye series y patrones utilizando objetos, sonidos, movimientos y agrupaciones de elementos del entorno.'),
(3,2,13,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.13.4. Explica los criterios utilizados para agrupar, ordenar y establecer relaciones entre objetos de su entorno.'),
(3,2,14,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.14.1. Ordena secuencias numéricas ascendentes y descendentes con números naturales del 1 al 10 y con números ordinales hasta el quinto, para explicar situaciones cotidianas.'),
(3,2,15,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.14.2. Resuelve situaciones cotidianas de comparación, adición y sustracción, utilizando colecciones de objetos con números naturales hasta el 10 y el conteo de colecciones de objetos hasta el 20.'),
(3,2,16,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.14.3. Explica el proceso de resolución de problemas matemáticos cotidianos, demostrando comprensión del concepto de cantidad y proponiendo diferentes estrategias de solución.'),
(3,2,17,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.15.1. Reconoce objetos del entorno, figuras y cuerpos geométricos presentes en elementos de uso cotidiano.'),
(3,2,18,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.15.2. Clasifica objetos del entorno según su tamaño, longitud, capacidad, peso o temperatura, y expresa verbalmente los criterios de la agrupación.'),
(3,2,19,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.15.3. Describe la ubicación de objetos (arriba/abajo, cerca/lejos, dentro/fuera) utilizando nociones espaciales en espacios conocidos, representando mediante dibujos o construcciones simples las relaciones espaciales observadas.'),
(3,2,20,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.16.1. Utiliza unidades de medida no convencionales y el conteo hasta el 20 para resolver situaciones cotidianas relacionadas con la longitud, el peso y el precio de objetos del entorno.'),
(3,2,21,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.16.2. Ordena secuencias temporales de actividades cotidianas utilizando nociones y unidades básicas de tiempo.'),
(3,2,22,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.16.3. Clasifica monedas y billetes del sistema monetario ecuatoriano en actividades lúdicas para desarrollar nociones de ahorro y gasto responsable.'),
(3,2,23,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.17.1. Representa datos de situaciones cotidianas mediante pictogramas y tablas simples de frecuencia, identificando eventos probables y no probables del entorno.'),
(3,2,24,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.17.2. Registra información sobre eventos de su entorno identificando patrones simples mediante dibujos, símbolos o explicaciones orales.'),
(3,2,25,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.17.3. Utiliza la información recolectada para tomar decisiones sencillas en su vida diaria (qué ropa usar según el clima, cuándo regar una planta, qué juego elegir según el número de participantes), explicando el porqué de sus decisiones.'),
(3,2,26,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.8.1. Identifica las características, necesidades (alimento, aire y agua) y hábitats de los seres vivos, reconociendo tipos de plantas y animales de su entorno.'),
(3,2,27,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.8.2. Diferencia objetos inertes y seres vivos de su entorno en función de sus características, necesidades y hábitats.'),
(3,2,28,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.8.3. Demuestra actitudes de curiosidad, respeto y cuidado hacia las plantas, los animales y sus hábitats.'),
(3,2,29,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.9.1. Explora las partes de su cuerpo y los órganos de los sentidos, relacionando sus funciones y percepciones mediante experiencias sensoriales.'),
(3,2,30,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.9.2. Expresa su imagen corporal a través de diferentes formas de representación, aceptando sus características y reconociendo semejanzas y diferencias con los demás.'),
(3,2,31,'CURRÍCULO INTEGRADOR','Descubrimiento del medio natural','I.CI.1.9.3. Practica hábitos de vida saludable valorando su importancia para el cuidado integral del cuerpo.'),
(3,3,1,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.18.1. Interpreta la silueta y los paratextos (soporte, formato, tipografía, imagen, color, estructura externa) de diversos textos escritos cotidianos para deducir su contenido y uso.'),
(3,3,2,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.18.2. Diferencia la imagen del texto escrito en diversos materiales impresos (cuentos, carteles, etiquetas, señalética), explicando cómo cada elemento aporta información diferente y demostrando curiosidad por explorar nuevos tipos de textos de su entorno.'),
(3,3,3,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.19.1. Reconoce palabras y expresiones coloquiales de su localidad (términos, dichos populares, entre otros), así como la entonación y pronunciación de diferentes dialectos del habla castellana del país, interactuando respetuosamente con sus hablantes.'),
(3,3,4,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.19.2. Utiliza expresiones coloquiales de su región en situaciones cotidianas, demostrando aprecio por la diversidad lingüística mediante juegos, canciones y narraciones que incluyen expresiones de diferentes dialectos o lenguas originarias.'),
(3,3,5,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.20.1. Adapta el tono de voz, los gestos, la entonación y el vocabulario según la situación comunicativa.'),
(3,3,6,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.20.2. Participa activamente en conversaciones, narraciones y recitaciones con diferentes interlocutores (pares, adultos y grupos), comunicando sus ideas de manera clara y respetuosa, y demostrando interés por escuchar y responder apropiadamente a los demás.'),
(3,3,7,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.20.3. Emplea recursos visuales y audiovisuales para acompañar sus expresiones orales en situaciones comunicativas creativas.'),
(3,3,8,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.21.1. Explora textos impresos de su entorno, diferenciando entre imagen y palabras, identificando los elementos del texto (personajes, escenarios y eventos) y relacionando el contenido con sus experiencias y conocimientos previos.'),
(3,3,9,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.21.2. Anticipa situaciones y expresa ideas sobre el contenido de textos impresos a partir de imágenes, palabras y experiencias personales, mostrando interés y disfrute por compartir lo leído.'),
(3,3,10,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.22.1. Utiliza recursos impresos y digitales de la biblioteca del aula para explorar la lectura como fuente de placer y aprendizaje, registrando la información obtenida mediante dibujos y otras representaciones gráficas.'),
(3,3,11,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.22.2. Demuestra disfrute por la lectura, eligiendo voluntariamente libros de su interés, compartiendo con entusiasmo lo leído y creando representaciones gráficas creativas que reflejan su comprensión personal de los textos.'),
(3,3,12,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.23.1. Utiliza códigos propios de la escritura y diferentes recursos para representar ideas, sentimientos y expresiones mediante producciones gráficas y escritas, demostrando iniciativa e interés por la escritura mediante el uso de sus propios códigos.'),
(3,3,13,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.23.2. Participa en la creación colectiva de cuentos y poemas sencillos, aportando ideas creativas y expresando experiencias personales.'),
(3,3,14,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.24.1. Disfruta la escucha de textos literarios, mostrando atención e interés por las palabras e ideas y estableciendo relaciones entre lo escuchado y sus experiencias personales.'),
(3,3,15,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.24.2. Representa de forma creativa pasajes de textos literarios escuchados mediante dibujos, escenificaciones corporales o códigos propios, demostrando comprensión del contenido.'),
(3,3,16,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.24.3. Identifica personajes, acciones y emociones presentes en textos literarios escuchados y expresa oralmente sus apreciaciones sobre las ideas del texto.'),
(3,3,17,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.25.1. Reconoce la función de íconos básicos en dispositivos digitales, utilizando herramientas digitales sencillas.'),
(3,3,18,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.25.4. Resuelve problemas digitales sencillos con perseverancia, probando estrategias básicas o solicitando ayuda cuando es necesario, sin abandonar la actividad fácilmente.'),
(3,3,19,'CURRÍCULO INTEGRADOR','Expresión y comunicación','I.CI.1.25.5. Aplica normas básicas de seguridad digital, como no compartir claves, pedir ayuda a un adulto antes de usar dispositivos y no responder mensajes de personas desconocidas.'),
(3,4,1,'ECA','Identidad y expresión personal','I.ECA.1.1.1. Explora las cualidades sensoriales de la voz, el cuerpo y elementos del entorno natural y artificial.'),
(3,4,2,'ECA','Identidad y expresión personal','I.ECA.1.1.2. Diferencia las cualidades sensoriales de imágenes, sonidos, olores, sabores, texturas y movimientos corporales en experiencias de exploración.'),
(3,4,3,'ECA','Identidad y expresión personal','I.ECA.1.1.3. Expresa emociones, gustos e ideas mediante el lenguaje verbal, corporal, gráfico y sonoro en situaciones lúdicas.'),
(3,4,4,'ECA','Identidad y expresión personal','I.ECA.1.1.4. Muestra curiosidad y disfrute por la exploración sensorial.'),
(3,4,5,'ECA','Identidad y expresión personal','I.ECA.1.3.1. Crea producciones artísticas individuales sencillas (dibujos, sonidos, movimientos) para expresar lo que siente, piensa o imagina.'),
(3,4,6,'ECA','Identidad y expresión personal','I.ECA.1.3.2. Explora las posibilidades expresivas de su cuerpo en actividades de movimiento y dramatización.'),
(3,5,1,'ECA','Relación y creación colectiva','I.ECA.1.4.1. Participa en producciones artísticas colectivas mostrando cooperación, empatía y respeto hacia los demás.'),
(3,5,2,'ECA','Relación y creación colectiva','I.ECA.1.4.2. Sigue la planificación del trabajo en producciones colectivas, aportando ideas y asumiendo responsabilidades compartidas.'),
(3,6,1,'ECA','Arte, cultura y entorno','I.ECA.1.2.1. Diferencia manifestaciones culturales y artísticas del entorno próximo, identificando a sus actores o creadores y expresando las emociones que le generan.'),
(3,6,2,'ECA','Arte, cultura y entorno','I.ECA.1.2.2. Reconoce, mediante lenguaje corporal, gráfico o verbal, emociones básicas (alegría, tristeza, calma, sorpresa) al observar imágenes o escuchar piezas musicales.'),
(3,7,1,'EDUCACIÓN FÍSICA','Prácticas lúdicas: los juegos y el jugar','I.EF.1.1.1. Participa en diferentes tipos de juegos (tradicionales, con elementos, de persecución, colectivos, individuales) respetando su derecho y el de sus pares a jugar, demostrando dominio progresivo de sus acciones motrices y emociones.'),
(3,7,2,'EDUCACIÓN FÍSICA','Prácticas lúdicas: los juegos y el jugar','I.EF.1.1.2. Identifica sus estados corporales, sensaciones y emociones durante su participación en juegos, a partir de sus decisiones y acciones, para fortalecer su autorregulación.'),
(3,7,3,'EDUCACIÓN FÍSICA','Prácticas lúdicas: los juegos y el jugar','I.EF.1.2.1. Participa en diferentes juegos ejecutando acciones pertinentes al rol ocupado en el juego.'),
(3,7,4,'EDUCACIÓN FÍSICA','Prácticas lúdicas: los juegos y el jugar','I.EF.1.2.2. Respeta reglas simples construidas colaborativamente para participar o jugar, asegurando el cuidado, seguridad e higiene personal y grupal.'),
(3,7,5,'EDUCACIÓN FÍSICA','Prácticas lúdicas: los juegos y el jugar','I.EF.1.2.3. Colabora con sus pares para resolver objetivos comunes durante diferentes juegos, cuidando los espacios y materiales utilizados.'),
(3,8,1,'EDUCACIÓN FÍSICA','Prácticas gimnásticas','I.EF.1.3.1. Realiza movimientos y posiciones corporales de acuerdo con sus posibilidades motrices, atendiendo a sus emociones y sensaciones y a las de los demás.'),
(3,8,2,'EDUCACIÓN FÍSICA','Prácticas gimnásticas','I.EF.1.3.2. Practica habilidades motrices básicas y movimientos gimnásticos, reconociendo sus dificultades y logros en el desarrollo de cada práctica.'),
(3,8,3,'EDUCACIÓN FÍSICA','Prácticas gimnásticas','I.EF.1.3.3. Respeta las diferentes posibilidades de movimiento y capacidades corporales propias y de sus pares durante las prácticas gimnásticas.'),
(3,8,4,'EDUCACIÓN FÍSICA','Prácticas gimnásticas','I.EF.1.4.1. Aplica acuerdos básicos de seguridad para el cuidado de sí mismo, de sus pares y del ambiente durante la ejecución de destrezas gimnásticas y acrobacias básicas.'),
(3,8,5,'EDUCACIÓN FÍSICA','Prácticas gimnásticas','I.EF.1.4.2. Realiza destrezas gimnásticas y acrobacias básicas, demostrando progresiva confianza en sus posibilidades de movimiento.'),
(3,9,1,'EDUCACIÓN FÍSICA','Prácticas corporales expresivo-comunicativas','I.EF.1.5.1. Describe características de prácticas expresivo-comunicativas de la cultura cercana y local.'),
(3,9,2,'EDUCACIÓN FÍSICA','Prácticas corporales expresivo-comunicativas','I.EF.1.5.2. Participa en prácticas expresivo-comunicativas de su entorno como manifestaciones culturales.'),
(3,9,3,'EDUCACIÓN FÍSICA','Prácticas corporales expresivo-comunicativas','I.EF.1.6.1. Comunica mensajes corporales utilizando gestos, posturas, tipos de movimiento según el tiempo y el espacio, emociones y estados de ánimo durante prácticas expresivo-comunicativas.'),
(3,9,4,'EDUCACIÓN FÍSICA','Prácticas corporales expresivo-comunicativas','I.EF.1.6.2. Participa en prácticas corporales expresivo-comunicativas respetando acuerdos simples de interacción grupal.'),
(3,9,5,'EDUCACIÓN FÍSICA','Prácticas corporales expresivo-comunicativas','I.EF.1.6.3. Reconoce diferentes formas de expresión corporal propias y de sus pares durante actividades expresivo-comunicativas.')
ON CONFLICT DO NOTHING;
-- Funciones internas: sólo llamadas por RPC con propietario y verificaciones explícitas.
CREATE OR REPLACE FUNCTION public.v70_norm(p text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $$
 SELECT trim(regexp_replace(translate(upper(coalesce(p,'')),'ÁÉÍÓÚÜ','AEIOUU'),'[_ ]+',' ','g'))
$$;
CREATE OR REPLACE FUNCTION public.v70_level(p text) RETURNS smallint LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $$
 SELECT CASE public.v70_norm(p) WHEN 'INICIAL I' THEN 1 WHEN 'INICIAL II' THEN 2 WHEN 'PRIMERO EGB' THEN 3 WHEN 'PREPARATORIA' THEN 3 ELSE 0 END::smallint
$$;
CREATE OR REPLACE FUNCTION public.v70_year() RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE y text; BEGIN
 SELECT anio_lectivo INTO y FROM public.institution_settings WHERE id=1;
 IF y IS DISTINCT FROM '2026-2027' THEN RAISE EXCEPTION 'Catálogo V70 no vigente para este año'; END IF;
 RETURN y;
END $$;
CREATE OR REPLACE FUNCTION public.v70_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.activo IS TRUE AND p.rol='ADMIN')
$$;
CREATE OR REPLACE FUNCTION public.v70_scope(p_course_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE c record; a boolean; t boolean; eca boolean; ef boolean; ci boolean; w int[]:='{}'; r int[]:='{}'; n smallint;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=auth.uid() AND activo IS TRUE) THEN RAISE EXCEPTION 'Sin sesión activa'; END IF;
 SELECT id,nombre,jornada INTO c FROM public.courses WHERE id=p_course_id AND activo IS TRUE;
 IF NOT FOUND THEN RETURN NULL; END IF;
 n:=public.v70_level(c.nombre);
 IF n=0 THEN RETURN NULL; END IF;
 a:=public.v70_admin(); t:=coalesce(public.is_course_tutor(c.id),false);
 SELECT coalesce(bool_or(public.v70_norm(s.asignatura) IN ('ECA','EDUCACION CULTURAL Y ARTISTICA','EDUCACION CULTURAL ARTISTICA')),false),
 coalesce(bool_or(public.v70_norm(s.asignatura)='EDUCACION FISICA'),false),
 coalesce(bool_or(public.v70_norm(s.asignatura) LIKE 'CURRICULO INTEGRADOR%' OR public.v70_norm(s.asignatura) LIKE 'AMBITOS DE APRENDIZAJE%'),false)
 INTO eca,ef,ci FROM public.schedules s JOIN public.teachers d ON d.id=s.teacher_id
 WHERE d.profile_id=auth.uid() AND d.activo IS TRUE AND s.activo IS TRUE AND s.course_id=c.id;
 IF a OR t THEN w:=ARRAY[0,1,2,3]; END IF;
 IF ci AND NOT(a OR t) THEN w:=ARRAY[1,2,3]; END IF;
 IF n=3 AND (a OR eca) THEN w:=w||ARRAY[4,5,6]; END IF;
 IF n=3 AND (a OR ef) THEN w:=w||ARRAY[7,8,9]; END IF;
 IF a OR t THEN r:=CASE WHEN n=3 THEN ARRAY[0,1,2,3,4,5,6,7,8,9] ELSE ARRAY[0,1,2,3] END;
 ELSE r:=w; END IF;
 IF cardinality(r)=0 THEN RETURN NULL; END IF;
 RETURN jsonb_build_object('id',c.id,'nombre',c.nombre,'jornada',c.jornada,'nivel',n,'lectura',r,'escritura',w,'admin',a,'tutor',t);
END $$;
CREATE OR REPLACE FUNCTION public.v70_roster(p_course_id uuid,p_year text) RETURNS TABLE(id uuid,nombre text,cedula text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT s.id,s.nombre,s.cedula FROM public.students s WHERE s.course_id=p_course_id AND s.estado='ACTIVO'
 AND EXISTS(SELECT 1 FROM public.student_enrollments e WHERE e.student_id=s.id AND e.course_id=p_course_id
 AND e.anio_lectivo=p_year AND e.estado='ACTIVO' AND e.fecha_salida IS NULL)
 ORDER BY s.nombre,s.id
$$;
CREATE OR REPLACE FUNCTION public.v70_locks(p_course_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE j jsonb; y text:=public.v70_year();
BEGIN
 SELECT jsonb_agg(to_jsonb(s)) INTO j FROM public.v68_status(p_course_id=>p_course_id) s;
 IF jsonb_typeof(j) IS DISTINCT FROM 'array' OR jsonb_array_length(j)<>3
 OR (SELECT count(DISTINCT k->>'trimestre') FROM jsonb_array_elements(j) k WHERE k->>'trimestre' IN ('1','2','3')
 AND k->>'anio_lectivo'=y AND jsonb_typeof(k->'bloqueado')='boolean' AND k->>'course_id'=p_course_id::text)<>3
 THEN RAISE EXCEPTION 'No se pudo confirmar el cierre V68 para este curso'; END IF;
 RETURN j;
END $$;
CREATE OR REPLACE FUNCTION public.v70_courses() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE y text:=public.v70_year(); c record; a jsonb; result jsonb:='[]';
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=auth.uid() AND activo IS TRUE) THEN RAISE EXCEPTION 'Sin sesión activa'; END IF;
 FOR c IN SELECT id FROM public.courses WHERE activo IS TRUE AND public.v70_level(nombre)>0 ORDER BY public.v70_level(nombre),jornada,nombre LOOP
  a:=public.v70_scope(c.id); IF a IS NOT NULL THEN result:=result||jsonb_build_array(a); END IF;
 END LOOP;
 RETURN result;
END $$;
CREATE OR REPLACE FUNCTION public.v70_get(p_course_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE a jsonb:=public.v70_scope(p_course_id); y text:=public.v70_year(); roster jsonb; catalog jsonb; grades jsonb; locks jsonb; tutor_name text; certs jsonb; socio jsonb:='[]'::jsonb;
BEGIN
 IF a IS NULL THEN RAISE EXCEPTION 'Curso no autorizado'; END IF;
 locks:=public.v70_locks(p_course_id);
 SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY s.nombre,s.id),'[]') INTO roster FROM public.v70_roster(p_course_id,y) s;
 SELECT coalesce(jsonb_agg(to_jsonb(c) ORDER BY c.grupo,c.indicador),'[]') INTO catalog FROM public.v70_curriculum c
 WHERE c.nivel=(a->>'nivel')::int AND (a->'lectura') @> jsonb_build_array(c.grupo);
 SELECT coalesce(jsonb_agg(to_jsonb(g)-'usuario_id'),'[]') INTO grades FROM public.v70_qualitative g
 JOIN public.v70_roster(p_course_id,y) s ON s.id=g.student_id
 WHERE g.course_id=p_course_id AND g.anio_lectivo=y AND (a->'lectura') @> jsonb_build_array(g.grupo);
 SELECT string_agg(DISTINCT d.nombre, ' / ' ORDER BY d.nombre) INTO tutor_name FROM public.schedules h JOIN public.teachers d ON d.id=h.teacher_id
 WHERE h.course_id=p_course_id AND h.activo IS TRUE AND d.activo IS TRUE
 AND (public.v70_norm(h.asignatura)='TUTORIA' OR public.v70_norm(h.asignatura) LIKE 'ACOMPANAMIENTO INTEGRAL%');
 -- Sólo administración o tutoría completa del curso; no se exponen datos socioemocionales a docentes de materia.
 IF (a->'lectura') @> jsonb_build_array(0) THEN
 SELECT coalesce(jsonb_agg(jsonb_build_object('student_id',e.student_id,'trimestre',e.trimestre,
   'habilidad_codigo',e.habilidad_codigo,'valor',e.valor) ORDER BY e.student_id,e.trimestre,e.habilidad_codigo),'[]') INTO socio
 FROM public.socioemotional_evaluations e
 JOIN public.v70_roster(p_course_id,y) s ON s.id=e.student_id
 WHERE e.course_id=p_course_id AND e.trimestre BETWEEN 1 AND 3;
 END IF;
 IF (a->>'admin')::boolean THEN
 SELECT coalesce(jsonb_agg(to_jsonb(f)),'[]') INTO certs FROM public.v70_certificates f
 JOIN public.v70_roster(p_course_id,y) s ON s.id=f.student_id WHERE f.course_id=p_course_id AND f.anio_lectivo=y;
 ELSE certs:='[]'; END IF;
 RETURN jsonb_build_object('curso',a,'anio',y,'estudiantes',roster,'catalogo',catalog,'registros',grades,'cierres',locks,'tutor',tutor_name,'certificados',certs,'socio',socio);
END $$;
CREATE OR REPLACE FUNCTION public.v70_save(p_course_id uuid,p_trimestre smallint,p_grupo smallint,p_changes jsonb) RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE a jsonb; y text; locks jsonb; x jsonb; g jsonb; old public.v70_qualitative%ROWTYPE; nw public.v70_qualitative%ROWTYPE;
 sid uuid; rev bigint; sm text; an text; note text; cnt int:=0; had boolean;
BEGIN
 IF p_trimestre IS NULL OR p_trimestre NOT BETWEEN 1 AND 3 OR p_grupo IS NULL THEN RAISE EXCEPTION 'Selección inválida'; END IF;
 IF jsonb_typeof(p_changes) IS DISTINCT FROM 'array' OR jsonb_array_length(p_changes) NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'Lote inválido'; END IF;
 IF (SELECT count(DISTINCT j->>'student_id') FROM jsonb_array_elements(p_changes) j)<>jsonb_array_length(p_changes) THEN RAISE EXCEPTION 'Estudiante duplicado'; END IF;
 LOCK TABLE public.v60_grade_period_locks,public.v68_course_locks IN SHARE MODE;
 LOCK TABLE public.v70_qualitative IN SHARE ROW EXCLUSIVE MODE;
 a:=public.v70_scope(p_course_id); y:=public.v70_year();
 IF a IS NULL OR NOT ((a->'escritura') @> jsonb_build_array(p_grupo)) THEN RAISE EXCEPTION 'Grupo no autorizado'; END IF;
 locks:=public.v70_locks(p_course_id);
 IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(locks) l WHERE (l->>'trimestre')::int=p_trimestre AND (l->>'bloqueado')::boolean IS FALSE) THEN RAISE EXCEPTION 'Trimestre cerrado'; END IF;
 FOR x IN SELECT value FROM jsonb_array_elements(p_changes) LOOP
  sid:=(x->>'student_id')::uuid; rev:=(x->>'revision')::bigint; g:=x->'notas'; sm:=nullif(x->>'resumen',''); an:=nullif(x->>'anual',''); note:=nullif(x->>'recomendacion','');
  IF NOT EXISTS(SELECT 1 FROM public.v70_roster(p_course_id,y) s WHERE s.id=sid) THEN RAISE EXCEPTION 'Matrícula no vigente'; END IF;
  IF EXISTS(SELECT 1 FROM public.v70_certificates f WHERE f.anio_lectivo=y AND f.course_id=p_course_id AND f.student_id=sid) THEN RAISE EXCEPTION 'Existe certificado emitido; solicite revisión institucional'; END IF;
  IF jsonb_typeof(g) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Notas no válidas'; END IF;
  IF p_grupo=0 THEN
   IF g<>'{}' OR sm IS NOT NULL OR an IS NOT NULL THEN RAISE EXCEPTION 'Recomendación no admite notas'; END IF;
  ELSE
   IF note IS NOT NULL OR (p_trimestre<>3 AND an IS NOT NULL) THEN RAISE EXCEPTION 'Campo no permitido'; END IF;
   IF sm IS NOT NULL AND g='{}'::jsonb THEN RAISE EXCEPTION 'La valoración global requiere al menos una destreza registrada'; END IF;
   IF an IS NOT NULL AND g='{}'::jsonb AND NOT EXISTS(
     SELECT 1 FROM public.v70_qualitative q WHERE q.anio_lectivo=y AND q.course_id=p_course_id
       AND q.student_id=sid AND q.grupo=p_grupo AND q.trimestre IN (1,2) AND q.notas<>'{}'::jsonb
   ) THEN RAISE EXCEPTION 'La valoración anual requiere destrezas registradas durante el año'; END IF;
   IF EXISTS(SELECT 1 FROM jsonb_each_text(g) v WHERE v.value IS NULL OR v.value NOT IN ('A+','A-','B+','B-','C+','C-','D+','D-','E+','E-')
    OR NOT EXISTS(SELECT 1 FROM public.v70_curriculum c WHERE c.nivel=(a->>'nivel')::int AND c.grupo=p_grupo AND c.indicador::text=v.key))
   THEN RAISE EXCEPTION 'Destreza o valoración inválida'; END IF;
  END IF;
  SELECT * INTO old FROM public.v70_qualitative q WHERE q.anio_lectivo=y AND q.course_id=p_course_id AND q.student_id=sid AND q.trimestre=p_trimestre AND q.grupo=p_grupo;
  had:=FOUND;
  IF rev IS NULL OR rev<>(CASE WHEN had THEN old.revision ELSE 0 END) THEN RAISE EXCEPTION 'Registro actualizado por otro usuario; recargue'; END IF;
  IF had AND (NOT (g ?& ARRAY(SELECT jsonb_object_keys(old.notas))) OR (old.resumen IS NOT NULL AND sm IS NULL) OR (old.anual IS NOT NULL AND an IS NULL) OR (old.recomendacion IS NOT NULL AND note IS NULL))
   THEN RAISE EXCEPTION 'No se permite borrar valores registrados'; END IF;
  INSERT INTO public.v70_qualitative(anio_lectivo,course_id,student_id,trimestre,grupo,notas,resumen,anual,recomendacion,usuario_id)
  VALUES(y,p_course_id,sid,p_trimestre,p_grupo,g,sm,an,note,auth.uid())
  ON CONFLICT(anio_lectivo,course_id,student_id,trimestre,grupo) DO UPDATE SET
   notas=EXCLUDED.notas,resumen=EXCLUDED.resumen,anual=EXCLUDED.anual,recomendacion=EXCLUDED.recomendacion,
   revision=v70_qualitative.revision+1,actualizado_en=now(),usuario_id=auth.uid() RETURNING * INTO nw;
  INSERT INTO public.v70_history(anterior,nuevo,usuario_id) VALUES(CASE WHEN had THEN to_jsonb(old) ELSE NULL END,to_jsonb(nw),auth.uid());
  cnt:=cnt+1;
 END LOOP;
 RETURN jsonb_build_object('ok',true,'guardados',cnt);
END $$;
-- Aprobación administrativa explícita, al finalizar el año y con todos los cierres.
CREATE OR REPLACE FUNCTION public.v70_emit(p_course_id uuid,p_student_ids uuid[],p_fecha date) RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE a jsonb; y text; l jsonb; sid uuid; st record; count_groups int; f public.v70_certificates%ROWTYPE; result jsonb:='[]';
BEGIN
 IF NOT public.v70_admin() THEN RAISE EXCEPTION 'Solo administración puede aprobar la emisión'; END IF;
 IF p_fecha IS NULL OR p_fecha<'2027-06-25'::date OR p_fecha>(now() AT TIME ZONE 'America/Guayaquil')::date
  THEN RAISE EXCEPTION 'Fecha de emisión fuera del período de finalización'; END IF;
 IF cardinality(p_student_ids) IS NULL OR cardinality(p_student_ids) NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'Seleccione estudiantes'; END IF;
 LOCK TABLE public.v60_grade_period_locks,public.v68_course_locks IN SHARE MODE;
 LOCK TABLE public.v70_qualitative IN SHARE MODE;
 LOCK TABLE public.v70_certificates IN SHARE ROW EXCLUSIVE MODE;
 a:=public.v70_scope(p_course_id); y:=public.v70_year(); IF a IS NULL THEN RAISE EXCEPTION 'Curso no autorizado'; END IF;
 l:=public.v70_locks(p_course_id);
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(l) x WHERE (x->>'bloqueado')::boolean IS NOT TRUE) THEN RAISE EXCEPTION 'Complete el cierre de los tres trimestres'; END IF;
 SELECT count(DISTINCT grupo) INTO count_groups FROM public.v70_curriculum WHERE nivel=(a->>'nivel')::int;
 FOREACH sid IN ARRAY p_student_ids LOOP
  SELECT * INTO st FROM public.v70_roster(p_course_id,y) s WHERE s.id=sid;
  IF NOT FOUND THEN RAISE EXCEPTION 'Matrícula no vigente'; END IF;
  IF coalesce(trim(st.cedula),'')='' THEN RAISE EXCEPTION 'Falta documento de identidad en la matrícula'; END IF;
  -- No se exige evaluar cada destreza en cada trimestre. Para emisión, se exige
  -- al menos una valoración de cada destreza durante el año y confirmación anual.
  IF (SELECT count(*) FROM public.v70_qualitative q WHERE q.course_id=p_course_id AND q.student_id=sid AND q.anio_lectivo=y
      AND q.trimestre=3 AND q.grupo>0 AND q.anual IS NOT NULL)<>count_groups
   OR EXISTS(SELECT 1 FROM public.v70_curriculum c WHERE c.nivel=(a->>'nivel')::int AND NOT EXISTS(
      SELECT 1 FROM public.v70_qualitative q WHERE q.course_id=p_course_id AND q.student_id=sid AND q.anio_lectivo=y
        AND q.grupo=c.grupo AND q.notas ? (c.indicador::text)))
   OR EXISTS(SELECT 1 FROM public.v70_qualitative q WHERE q.course_id=p_course_id AND q.student_id=sid AND q.anio_lectivo=y
      AND q.grupo>0 AND q.notas<>'{}'::jsonb AND q.resumen IS NULL)
  THEN RAISE EXCEPTION 'Faltan destrezas evaluadas durante el año o valoraciones globales/anuales confirmadas'; END IF;
  INSERT INTO public.v70_certificates(anio_lectivo,course_id,student_id,fecha,aprobado_por,nombre,documento,grado,jornada)
   VALUES(y,p_course_id,sid,p_fecha,auth.uid(),st.nombre,st.cedula,a->>'nombre',a->>'jornada') ON CONFLICT(anio_lectivo,course_id,student_id) DO NOTHING;
  SELECT * INTO f FROM public.v70_certificates WHERE anio_lectivo=y AND course_id=p_course_id AND student_id=sid;
  result:=result||jsonb_build_array(to_jsonb(f));
 END LOOP;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.v70_norm(text),public.v70_level(text),public.v70_year(),public.v70_admin(),public.v70_scope(uuid),public.v70_roster(uuid,text),public.v70_locks(uuid),
 public.v70_courses(),public.v70_get(uuid),public.v70_save(uuid,smallint,smallint,jsonb),public.v70_emit(uuid,uuid[],date) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.v70_courses(),public.v70_get(uuid),public.v70_save(uuid,smallint,smallint,jsonb),public.v70_emit(uuid,uuid[],date) TO authenticated;
DO $$
BEGIN
 IF (SELECT count(*) FROM public.v70_curriculum WHERE nivel=1)<>62 OR (SELECT count(*) FROM public.v70_curriculum WHERE nivel=2)<>75 OR (SELECT count(*) FROM public.v70_curriculum WHERE nivel=3)<>101
 THEN RAISE EXCEPTION 'Catálogo inconsistente'; END IF;
END $$;
COMMIT;
