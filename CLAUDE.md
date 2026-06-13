# musician-app

App web de gestión para músico independiente (React 18 + TypeScript + Vite + Tailwind v4 + Zustand + React Router v6). Sin backend ni auth; persistencia en localStorage. Dev: `npm run dev` → http://localhost:5173.

## Estado actual

Rama:
feature/organization-stage2

Último commit:
8b5d30b — feat(projects): phase C3 - remove legacy track todos

## Migraciones completadas

### Booking

* Etapa 1 Organization Architecture ✅
* Etapa 2A Opportunity → Organization link ✅
* Etapa 2B Identity read from Organization ✅

Estado:
Organization es la fuente de verdad de identidad para Booking.

### Projects

#### Fase A — Unificación de tareas de proyecto

A1 ✅
A2 ✅
A3 ✅
A4 ✅
A5 ✅

Resultado:
Las tareas de proyecto viven exclusivamente en useTasksStore.

#### Fase B — Song como fuente de identidad

B1 ✅
B2 ✅
B3 ✅
B4 ✅
B5 ✅

Resultado:
Song es la única fuente de identidad de Track.
Track.title eliminado.
Track.durationSeconds eliminado.
songId obligatorio.

#### Fase C — Unificación de tareas de Track

C1 ✅
C2 ✅
C3 ✅

Resultado:
Las tareas de Track viven exclusivamente en useTasksStore.
Track.todos eliminado.
TodoItem eliminado.

## Arquitectura vigente

Organization
← Opportunity

Song
← Track

Task
← Project
← Track

Project:

* tracks
* tasks
* pages

Track:

* songId
* status
* order
* bitacora

Song:

* única fuente de identidad

Task:

* projectId?
* trackId?
* parentTaskId?

## Sistemas eliminados

* ProjectTodo
* ProjectSubtask
* Track.todos
* TodoItem
* Track.title
* Track.durationSeconds

## Pendientes grandes

No existen migraciones pendientes.

Próximas líneas posibles:

1. Launches
2. Proyecto ↔ Calendario
3. Proyecto ↔ Finanzas
4. Attention Engine para Proyectos
5. Dashboard de Proyectos

## Reglas de trabajo

* Trabajar SIEMPRE sobre el código existente.
* No rehacer arquitectura desde cero.
* Un problema estructural por iteración.
* Commit por sub-etapa.
* Build limpio obligatorio.
* Mantener compatibilidad y migraciones reversibles cuando sea posible.
