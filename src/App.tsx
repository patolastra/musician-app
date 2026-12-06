import { lazy, Suspense } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import AuthGate from './components/auth/AuthGate';
import AppShell from './components/layout/AppShell';
import Dashboard from './pages/Dashboard';
import ShowsPage from './pages/shows/ShowsPage';
import FinancesPage from './pages/finances/FinancesPage';
import RepertoirePage from './pages/repertoire/RepertoirePage';
import ContactsPage from './pages/contacts/ContactsPage';
import ProjectsPage from './pages/projects/ProjectsPage';
import TasksPage from './pages/tasks/TasksPage';
import PressPage from './pages/press/PressPage';
import RidersPage from './pages/riders/RidersPage';
import NotesPage from './pages/notes/NotesPage';
// El editor de notas es pesado: se carga solo al abrir una nota.
const NotePage = lazy(() => import('./pages/notes/NotePage'));
import DevNotesPage from './pages/dev/DevNotesPage';
import BookingLayout from './pages/booking/BookingLayout';
import WeekView from './pages/booking/WeekView';
import BoardView from './pages/booking/BoardView';
import ListView from './pages/booking/ListView';
import CalendarView from './pages/booking/CalendarView';
import MetricsView from './pages/booking/MetricsView';
import OpportunityDetail from './pages/booking/OpportunityDetail';

export default function App() {
  return (
    <HashRouter>
      <AuthGate>
      <Routes>
        <Route path="/" element={<AppShell />}>
          <Route index element={<Dashboard />} />
          <Route path="dev" element={<DevNotesPage />} />
          <Route path="booking" element={<BookingLayout />}>
            <Route index element={<WeekView />} />
            <Route path="tablero" element={<BoardView />} />
            <Route path="lista" element={<ListView />} />
            <Route path="calendario" element={<CalendarView />} />
            <Route path="metricas" element={<MetricsView />} />
          </Route>
          <Route path="booking/op/:id" element={<OpportunityDetail />} />
          <Route path="shows" element={<ShowsPage />} />
          <Route path="finanzas" element={<FinancesPage />} />
          <Route path="repertorio" element={<RepertoirePage />} />
          <Route path="contactos" element={<ContactsPage />} />
          <Route path="proyectos" element={<ProjectsPage />} />
          <Route path="tareas" element={<TasksPage />} />
          <Route path="prensa" element={<PressPage />} />
          <Route path="riders" element={<RidersPage />} />
          <Route path="notas" element={<NotesPage />} />
          <Route path="notas/:id" element={<Suspense fallback={null}><NotePage /></Suspense>} />
        </Route>
      </Routes>
      </AuthGate>
    </HashRouter>
  );
}
