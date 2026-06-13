import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import type {
  Opportunity, Interaction, Attachment, OpportunityStage,
} from '../types/booking';
import { todayISO, addDaysISO } from '../utils/booking/dates';

const FOLLOWUP_DAYS = 7;

type NewOpportunity = Omit<
  Opportunity,
  'id' | 'createdAt' | 'updatedAt' | 'interactions' | 'attachments'
> & Partial<Pick<Opportunity, 'interactions' | 'attachments'>>;

type NewInteraction = Omit<Interaction, 'id' | 'createdAt'>;

const STAGE_LABEL_FOR_LOG: Record<OpportunityStage, string> = {
  prospecto: 'Prospecto', contactada: 'Contactada', en_conversacion: 'En conversación',
  negociacion: 'Negociación', confirmada: 'Confirmada', realizada: 'Realizada',
  en_pausa: 'En pausa', cerrada_sin_exito: 'Cerrada sin éxito',
};

interface OpportunitiesState {
  opportunities: Opportunity[];

  addOpportunity: (data: NewOpportunity) => string;
  updateOpportunity: (id: string, updates: Partial<Omit<Opportunity, 'id' | 'createdAt'>>) => void;
  deleteOpportunity: (id: string) => void;
  getOpportunityById: (id: string) => Opportunity | undefined;

  addInteraction: (id: string, data: NewInteraction) => void;
  setStage: (id: string, stage: OpportunityStage, opts?: { reason?: string }) => void;
  setNextAction: (id: string, action: string, date: string | null) => void;

  /** Registrar mensaje enviado: interacción + firstContact + mueve a Contactada + auto follow-up. */
  logSent: (id: string, summary: string) => void;
  /** Registrar respuesta recibida: interacción + mueve a En conversación. */
  logReply: (id: string, summary: string) => void;

  archive: (id: string) => void;
  unarchive: (id: string) => void;
  close: (id: string, reason: string) => void;
  pause: (id: string) => void;
  reactivate: (id: string) => void;

  addAttachment: (id: string, data: Omit<Attachment, 'id' | 'addedAt'>) => void;
  removeAttachment: (id: string, attId: string) => void;
}

function applyInteraction(opp: Opportunity, data: NewInteraction): Opportunity {
  const interaction: Interaction = { ...data, id: nanoid(), createdAt: new Date().toISOString() };
  const interactions = [...opp.interactions, interaction];
  const lastContactDate =
    !opp.lastContactDate || data.date > opp.lastContactDate ? data.date : opp.lastContactDate;
  const firstContactDate =
    opp.firstContactDate ?? (data.direction === 'enviado' ? data.date : opp.firstContactDate);
  return { ...opp, interactions, lastContactDate, firstContactDate };
}

function systemInteraction(summary: string): NewInteraction {
  return { date: todayISO(), type: 'sistema', direction: null, summary, outcome: null };
}

export const useOpportunitiesStore = create<OpportunitiesState>()(
  persist(
    (set, get) => {
      const patch = (id: string, fn: (o: Opportunity) => Opportunity) =>
        set((s) => ({
          opportunities: s.opportunities.map((o) =>
            o.id === id ? { ...fn(o), updatedAt: new Date().toISOString() } : o
          ),
        }));

      return {
        opportunities: [],

        addOpportunity: (data) => {
          const id = nanoid();
          const now = new Date().toISOString();
          const opp: Opportunity = {
            interactions: [],
            attachments: [],
            ...data,
            id,
            createdAt: now,
            updatedAt: now,
          };
          set((s) => ({ opportunities: [...s.opportunities, opp] }));
          return id;
        },

        updateOpportunity: (id, updates) => patch(id, (o) => ({ ...o, ...updates })),
        deleteOpportunity: (id) =>
          set((s) => ({ opportunities: s.opportunities.filter((o) => o.id !== id) })),
        getOpportunityById: (id) => get().opportunities.find((o) => o.id === id),

        addInteraction: (id, data) => patch(id, (o) => applyInteraction(o, data)),

        setStage: (id, stage, opts) =>
          patch(id, (o) => {
            const withLog = applyInteraction(
              o,
              systemInteraction(`Etapa → ${STAGE_LABEL_FOR_LOG[stage]}`)
            );
            return {
              ...withLog,
              stage,
              closedReason: stage === 'cerrada_sin_exito' ? opts?.reason ?? o.closedReason : null,
            };
          }),

        setNextAction: (id, action, date) =>
          patch(id, (o) => ({ ...o, nextAction: action, nextActionDate: date })),

        logSent: (id, summary) =>
          patch(id, (o) => {
            let next = applyInteraction(o, {
              date: todayISO(), type: 'correo', direction: 'enviado',
              summary: summary || 'Mensaje enviado', outcome: null,
            });
            if (next.stage === 'prospecto') next = { ...next, stage: 'contactada' };
            return {
              ...next,
              nextAction: 'Revisar si respondió',
              nextActionDate: addDaysISO(todayISO(), FOLLOWUP_DAYS),
            };
          }),

        logReply: (id, summary) =>
          patch(id, (o) => {
            let next = applyInteraction(o, {
              date: todayISO(), type: 'correo', direction: 'recibido',
              summary: summary || 'Respondió', outcome: 'positivo',
            });
            const activeBefore = ['prospecto', 'contactada'];
            if (activeBefore.includes(next.stage)) next = { ...next, stage: 'en_conversacion' };
            return { ...next, nextAction: '', nextActionDate: null };
          }),

        archive: (id) => patch(id, (o) => ({ ...o, archivedAt: new Date().toISOString() })),
        unarchive: (id) => patch(id, (o) => ({ ...o, archivedAt: null })),

        close: (id, reason) =>
          patch(id, (o) => {
            const withLog = applyInteraction(o, systemInteraction(`Cerrada sin éxito: ${reason}`));
            return {
              ...withLog, stage: 'cerrada_sin_exito', closedReason: reason,
              nextAction: '', nextActionDate: null,
            };
          }),

        pause: (id) =>
          patch(id, (o) => {
            const withLog = applyInteraction(o, systemInteraction('En pausa'));
            return { ...withLog, stage: 'en_pausa' };
          }),

        reactivate: (id) =>
          patch(id, (o) => {
            const withLog = applyInteraction(o, systemInteraction('Reactivada para nueva temporada'));
            return {
              ...withLog, stage: 'prospecto', archivedAt: null, closedReason: null,
            };
          }),

        addAttachment: (id, data) =>
          patch(id, (o) => ({
            ...o,
            attachments: [
              ...o.attachments,
              { ...data, id: nanoid(), addedAt: new Date().toISOString() },
            ],
          })),
        removeAttachment: (id, attId) =>
          patch(id, (o) => ({
            ...o, attachments: o.attachments.filter((a) => a.id !== attId),
          })),
      };
    },
    { name: 'musician-opportunities' }
  )
);
