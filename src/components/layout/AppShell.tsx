import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import QuickCapture from '../dev/QuickCapture';
import UpdatePrompt from './UpdatePrompt';

export default function AppShell() {
  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
      <QuickCapture />
      <UpdatePrompt />
    </div>
  );
}
