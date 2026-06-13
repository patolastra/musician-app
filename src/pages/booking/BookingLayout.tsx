import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { useOpportunitiesStore } from '../../stores/useOpportunitiesStore';
import { useOrganizationsStore } from '../../stores/useOrganizationsStore';
import OpportunityForm, { type OpportunityFormData } from './OpportunityForm';

const SUBNAV = [
  { to: '.', label: 'Mi hora', end: true },
  { to: 'tablero', label: 'Tablero' },
  { to: 'lista', label: 'Lista' },
  { to: 'calendario', label: 'Calendario' },
  { to: 'metricas', label: 'Métricas' },
];

export default function BookingLayout() {
  const navigate = useNavigate();
  const addOpportunity = useOpportunitiesStore((s) => s.addOpportunity);
  const addOrganization = useOrganizationsStore((s) => s.addOrganization);
  const [modal, setModal] = useState(false);

  const handleCreate = (d: OpportunityFormData) => {
    // 2A: enlazar a una organización existente o crear una nueva con los datos del form.
    const organizationId = d.organizationId ?? addOrganization({
      name: d.name, type: d.type, city: d.city, channel: d.channel,
      contactIds: [], isRecurring: d.isRecurring,
    });
    const id = addOpportunity({
      ...d,
      organizationId,
      stage: 'prospecto',
      contactIds: [],
      nextAction: '',
      nextActionDate: null,
      firstContactDate: null,
      lastContactDate: null,
      summary: '',
      closedReason: null,
      archivedAt: null,
    });
    setModal(false);
    navigate(`/booking/op/${id}`);
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Booking</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Conseguí fechas con el mínimo esfuerzo</p>
        </div>
        <Button onClick={() => setModal(true)}><Plus size={16} /> Nueva oportunidad</Button>
      </div>

      <nav className="flex gap-1 border-b border-gray-200 dark:border-gray-700">
        {SUBNAV.map(({ to, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
                isActive
                  ? 'border-violet-600 text-violet-700 dark:text-violet-300'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-5">
        <Outlet />
      </div>

      <Modal isOpen={modal} onClose={() => setModal(false)} title="Nueva oportunidad" size="lg">
        <OpportunityForm onSubmit={handleCreate} onCancel={() => setModal(false)} />
      </Modal>
    </div>
  );
}
