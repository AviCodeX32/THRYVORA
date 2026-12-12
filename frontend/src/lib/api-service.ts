// Frontend-only integration boundary. Replace these contracts with your team's
// FastAPI service when its API is agreed. No endpoints or requests are invented.
import type { Proposal, Transaction, Limits } from "./mock-data";
export interface PaymentService {
  listProposals(): Promise<Proposal[]>;
  listTransactions(): Promise<Transaction[]>;
  savePermissions(limits: Limits): Promise<void>;
}
