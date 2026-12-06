import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, CalendarDays, DollarSign, Music2, BookUser,
  Disc3, CheckSquare, Newspaper, FileText, Download, Sun, Moon, Target, Bug, StickyNote,
} from 'lucide-react';
import { exportAllData } from '../../utils/exportData';
import { useThemeStore } from '../../stores/useThemeStore';
import SyncStatus from './SyncStatus';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/proyectos', label: 'Proyectos', icon: Disc3 },
  { to: '/booking', label: 'Booking', icon: Target },
  { to: '/shows', label: 'Shows', icon: CalendarDays },
  { to: '/finanzas', label: 'Finanzas', icon: DollarSign },
  { to: '/repertorio', label: 'Repertorio', icon: Music2 },
  { to: '/contactos', label: 'Contactos', icon: BookUser },
  { to: '/tareas', label: 'Tareas', icon: CheckSquare },
  { to: '/notas', label: 'Notas', icon: StickyNote },
  { to: '/prensa', label: 'Prensa', icon: Newspaper },
  { to: '/riders', label: 'Riders', icon: FileText },
  { to: '/dev', label: 'Notas dev', icon: Bug },
];

export default function Sidebar() {
  const { theme, toggle } = useThemeStore();
  return (
    <aside className="w-60 shrink-0 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col h-screen">
      <div className="px-4 py-5 border-b border-gray-200 dark:border-gray-700">
        <span className="font-bold text-[1.3rem] text-violet-700 dark:text-violet-300">🎵 Mi Música</span>
      </div>
      <nav className="flex-1 overflow-y-auto py-3">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2.5 text-base font-medium transition-colors ${
                isActive
                  ? 'bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 border-r-2 border-violet-700'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/40 hover:text-gray-900 dark:hover:text-gray-100'
              }`
            }
          >
            <Icon size={20} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="p-3 border-t border-gray-200 dark:border-gray-700 flex flex-col gap-1">
        <SyncStatus />
        <button
          onClick={toggle}
          className="flex items-center gap-2 w-full px-3 py-2 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/40 rounded-lg transition-colors"
        >
          {theme === 'dark' ? <><Sun size={14} /> Modo claro</> : <><Moon size={14} /> Modo oscuro</>}
        </button>
        <button
          onClick={exportAllData}
          className="flex items-center gap-2 w-full px-3 py-2 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/40 rounded-lg transition-colors"
        >
          <Download size={14} /> Exportar datos
        </button>
      </div>
    </aside>
  );
}
