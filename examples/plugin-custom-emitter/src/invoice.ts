import { Diffable } from '../diffable/decorator.js';

export type InvoiceStatus = 'draft' | 'sent' | 'paid';

@Diffable
export class Invoice {
  static readonly currency = 'EUR';

  id: string;
  total: number;
  status: InvoiceStatus;

  constructor(id: string, total: number, status: InvoiceStatus) {
    this.id = id;
    this.total = total;
    this.status = status;
  }
}
