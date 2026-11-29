import { defineClassDecorator } from '@a-dev-kit/lombok-typescript/legacy';
import { DIFFABLE_KEY } from './keys.js';

/** Marks a class for the diffable plugin, which generates `diff(other)`. */
export const Diffable = defineClassDecorator((backend, target) => {
  backend.metadata.set(DIFFABLE_KEY, target, undefined, true);
});
