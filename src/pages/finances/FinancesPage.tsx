import { useState } from 'react';
import { Plus, TrendingUp, TrendingDown, DollarSign, Pencil, Trash2 } from 'lucide-react';
import { useFinancesStore } from '../../stores/useFinancesStore';
import type { Transaction, TransactionType, PaymentStatus, TransactionCategory } from '../../types/finances';
import { TRANSACTION_CATEGORIES } from '../../types/finances';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Textarea from '../../components/ui/Textarea';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';

type FormData = Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>;

const EMPTY: FormData = {
  type: 'ingreso', amount: 0, currency: 'CLP', description: '',
  category: 'show', date: new Date().toISOString().split('T')[0],
  paymentStatus: 'pendiente', notes: '',
};

function TransactionForm({ initial = {}, onSubmit, onCancel }: {
  initial?: Partial<FormData>;
  onSubmit: (d: FormData) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<FormData>({ ...EMPTY, ...initial });
  const set = (f: keyof FormData, v: unknown) => setForm((p) => ({ ...p, [f]: v }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(form); }} className="flex flex-col gap-4">
      <Select label="Tipo" options={[{ value: 'ingreso', label: 'Ingreso' }, { value: 'gasto', label: 'Gasto' }]}
        value={form.type} onChange={(e) => set('type', e.target.value as TransactionType)} />
      <Input label="Descripción" value={form.description} onChange={(e) => set('description', e.target.value)} required />
      <div className="grid grid-cols-3 gap-3">
        <Input label="Monto" type="number" min={0} value={form.amount} onChange={(e) => set('amount', Number(e.target.value))} className="col-span-2" />
        <Select label="Moneda" options={[{ value: 'CLP', label: 'CLP' }, { value: 'USD', label: 'USD' }]}
          value={form.currency} onChange={(e) => set('currency', e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Select label="Categoría" options={TRANSACTION_CATEGORIES.map((c) => ({ value: c, label: c.charAt(0).toUpperCase() + c.slice(1) }))}
          value={form.category} onChange={(e) => set('category', e.target.value as TransactionCategory)} />
        <Select label="Estado de pago" options={[{ value: 'pendiente', label: 'Pendiente' }, { value: 'cobrado', label: 'Cobrado/Pagado' }, { value: 'cancelado', label: 'Cancelado' }]}
          value={form.paymentStatus} onChange={(e) => set('paymentStatus', e.target.value as PaymentStatus)} />
      </div>
      <Input label="Fecha" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} required />
      <Textarea label="Notas" value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={2} />
      <div className="flex gap-2 justify-end pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button type="submit">Guardar</Button>
      </div>
    </form>
  );
}

const paymentColor = { cobrado: 'green', pendiente: 'yellow', cancelado: 'red' } as const;
const paymentLabel = { cobrado: 'Cobrado', pendiente: 'Pendiente', cancelado: 'Cancelado' };

export default function FinancesPage() {
  const { transactions, addTransaction, updateTransaction, deleteTransaction, getTotalIngresos, getTotalGastos, getBalance } = useFinancesStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [typeFilter, setTypeFilter] = useState<TransactionType | 'todos'>('todos');

  const filtered = transactions
    .filter((t) => typeFilter === 'todos' || t.type === typeFilter)
    .sort((a, b) => b.date.localeCompare(a.date));

  const handleSubmit = (data: FormData) => {
    if (editing) updateTransaction(editing.id, data);
    else addTransaction(data);
    setModalOpen(false); setEditing(null);
  };

  const balance = getBalance();

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Finanzas</h1>
        <Button onClick={() => { setEditing(null); setModalOpen(true); }}><Plus size={16} /> Nueva transacción</Button>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Ingresos', value: getTotalIngresos(), icon: TrendingUp, color: 'text-green-600 dark:text-green-400' },
          { label: 'Gastos', value: getTotalGastos(), icon: TrendingDown, color: 'text-red-600 dark:text-red-400' },
          { label: 'Balance', value: balance, icon: DollarSign, color: balance >= 0 ? 'text-violet-700 dark:text-violet-300' : 'text-red-600 dark:text-red-400' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-4">
            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm mb-1">
              <Icon size={16} className={color} /> {label}
            </div>
            <p className={`text-xl font-bold ${color}`}>{formatCurrency(value)}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-2 mb-4">
        {(['todos', 'ingreso', 'gasto'] as const).map((f) => (
          <button key={f} onClick={() => setTypeFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${typeFilter === f ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
            {f === 'todos' ? 'Todos' : f === 'ingreso' ? 'Ingresos' : 'Gastos'}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<DollarSign size={40} />} title="Sin transacciones" description="Registrá ingresos y gastos para llevar tus finanzas." action={<Button onClick={() => setModalOpen(true)}><Plus size={16} /> Agregar</Button>} />
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
              <tr>
                {['Fecha', 'Descripción', 'Categoría', 'Tipo', 'Monto', 'Estado', ''].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <tr key={t.id} className="border-b border-gray-100 dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-700/40">
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400 whitespace-nowrap">{formatDate(t.date, 'd MMM yyyy')}</td>
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">{t.description}</td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400 capitalize">{t.category}</td>
                  <td className="px-4 py-3">
                    <Badge color={t.type === 'ingreso' ? 'green' : 'red'}>{t.type === 'ingreso' ? 'Ingreso' : 'Gasto'}</Badge>
                  </td>
                  <td className={`px-4 py-3 font-semibold ${t.type === 'ingreso' ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
                    {t.type === 'gasto' ? '-' : '+'}{formatCurrency(t.amount, t.currency)}
                  </td>
                  <td className="px-4 py-3"><Badge color={paymentColor[t.paymentStatus]}>{paymentLabel[t.paymentStatus]}</Badge></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <button onClick={() => { setEditing(t); setModalOpen(true); }} className="text-gray-400 dark:text-gray-500 hover:text-violet-600 p-1 transition-colors"><Pencil size={14} /></button>
                      <button onClick={() => { if (confirm('¿Eliminar?')) deleteTransaction(t.id); }} className="text-gray-400 dark:text-gray-500 hover:text-red-600 p-1 transition-colors"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => { setModalOpen(false); setEditing(null); }} title={editing ? 'Editar transacción' : 'Nueva transacción'}>
        <TransactionForm initial={editing ?? undefined} onSubmit={handleSubmit} onCancel={() => { setModalOpen(false); setEditing(null); }} />
      </Modal>
    </div>
  );
}
