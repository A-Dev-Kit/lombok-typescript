import {
  Memoize,
  Multiton,
  type MultitonClass,
  NonNull,
  Singleton,
} from '@a-dev-kit/lombok-typescript/stage3';

/** Stage 3 decorators: no `experimentalDecorators`, no `reflect-metadata`. */
@Singleton
class Config {
  loadedAt = Date.now();
}

@Multiton()
class RegionClient {
  constructor(readonly baseUrl = '') {}
}
const Regions = RegionClient as MultitonClass<typeof RegionClient>;

class Pricing {
  calls = 0;

  @Memoize()
  quote(sku: string): string {
    this.calls += 1;
    return `${sku}:${sku.length * 10}`;
  }
}

let defaultOwner: string | null = 'anon';

/** Stage 3 field decorators see the initial value, so `@NonNull` checks it at construction. */
class Account {
  @NonNull owner = defaultOwner as string;
}

const pricing = new Pricing();
pricing.quote('abc');
pricing.quote('abc');

new Account();
defaultOwner = null;
let rejected = false;
try {
  new Account();
} catch {
  rejected = true;
}

const eu = Regions.getInstance('eu', 'https://eu.api.example.com');

console.info('stage3 singleton same', new Config() === new Config());
console.info('stage3 multiton same key', eu === Regions.getInstance('eu', 'ignored'));
console.info('stage3 memoize calls', pricing.calls);
console.info('stage3 nonNull rejected', rejected);
