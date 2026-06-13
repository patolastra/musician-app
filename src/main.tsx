import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { runOrganizationBackfill } from './utils/booking/backfill'
import { runTrackSongsBackfill } from './utils/projects/backfillTrackSongs'

// Etapa 1: migración aditiva al iniciar (idempotente, no cambia comportamiento visible).
runOrganizationBackfill()
// Fase B2: backfill run-once de tracks → songs (enlaza songId; idempotente, invisible).
runTrackSongsBackfill()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
