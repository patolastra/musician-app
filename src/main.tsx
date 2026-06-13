import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { runOrganizationBackfill } from './utils/booking/backfill'
import { runProjectTasksBackfill } from './utils/projects/backfillProjectTasks'
import { runProjectTasksReconcile } from './utils/projects/reconcileProjectTasks'

// Etapa 1: migración aditiva al iniciar (idempotente, no cambia comportamiento visible).
runOrganizationBackfill()
// Fase A (A2): snapshot único de tareas de proyecto → useTasksStore (run-once, invisible).
runProjectTasksBackfill()
// Fase A (A3): top-up de reconciliación (run-once) para completar el snapshot antes de leer.
runProjectTasksReconcile()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
