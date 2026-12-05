import { RefreshCw } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

// Aviso de "versión nueva disponible" (portado de profeapps · PC/workspace.html).
// El service worker (vite-plugin-pwa, modo 'prompt') detecta cuando se subió una
// versión más nueva a internet que la que el navegador tiene cargada. En vez de
// recargar solo, mostramos un botón para que el usuario actualice cuando quiera.

// Cada cuánto preguntarle al servidor si hay una versión nueva (como profeapps: ~3 min).
const INTERVALO = 3 * 60 * 1000;

export default function UpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, r) {
      if (!r) return;
      // Chequeo periódico y al volver a la pestaña (GitHub Pages deja copias un rato).
      const revisar = () => { r.update().catch(() => {}); };
      setInterval(revisar, INTERVALO);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) revisar(); });
    },
  });

  if (!needRefresh) return null;

  return (
    <button
      type="button"
      onClick={() => void updateServiceWorker(true)}
      title="Se subió una versión nueva de la app. Recargá para usarla con los archivos al día."
      className="fixed left-1/2 top-4 z-[9700] -translate-x-1/2 flex items-center gap-2 rounded-full bg-green-700 px-4 py-2 text-sm font-semibold text-green-50 shadow-2xl hover:bg-green-600"
    >
      <RefreshCw size={15} /> Hay una versión nueva — Recargar
    </button>
  );
}
