import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { runOrganizationBackfill } from './utils/booking/backfill'

// Etapa 1: migración aditiva al iniciar (idempotente, no cambia comportamiento visible).
runOrganizationBackfill()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
