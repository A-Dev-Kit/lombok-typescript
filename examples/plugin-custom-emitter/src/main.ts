import 'reflect-metadata';
import { strict as assert } from 'node:assert';
import { Invoice } from './invoice.js';
import { applyAllGenerated } from '../.lombok/src/invoice.lombok.js';

applyAllGenerated({ Invoice });

const draft = new Invoice('INV-1', 120, 'draft');
const sent = new Invoice('INV-1', 150, 'sent');

assert.deepEqual(draft.diff(sent), ['total', 'status']);
assert.deepEqual(draft.diff(draft), []);

console.info(`INV-1 changed: ${draft.diff(sent).join(', ')}`);
