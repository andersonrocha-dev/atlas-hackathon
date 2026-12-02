/**
 * SYNTHETIC change tickets. `changeRequest` conforms to the report contract's
 * `ChangeRequest` (validated in tests); `meta` carries ticket-only details.
 */
import type { ChangeRequest } from '@atlas/analysis-contracts';
import ticket2841 from '../tickets/CVS-DEMO-2841.json';
import ticket2902 from '../tickets/CVS-DEMO-2902.json';
import ticket3017 from '../tickets/CVS-DEMO-3017.json';

export interface TicketMeta {
  priority: 'P0' | 'P1' | 'optional';
  notInP0?: true;
  currentBehavior: string;
  proposedBehavior: string;
  ruleIds: string[];
  entityIds: { regions: string[]; pharmacies: string[]; users: string[]; requests: string[] };
  scenarioTable?: string;
  openQuestions: string[];
}

export interface DemoTicket {
  synthetic: true;
  notice: string;
  changeRequest: ChangeRequest;
  meta: TicketMeta;
}

export const TICKETS = [ticket2841, ticket2902, ticket3017] as readonly DemoTicket[];

export function getTicket(id: string): DemoTicket | undefined {
  return TICKETS.find((ticket) => ticket.changeRequest.id === id);
}
