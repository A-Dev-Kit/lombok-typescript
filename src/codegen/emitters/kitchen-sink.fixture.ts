/**
 * Source text exercising every built-in emitter, used to pin the generated
 * companion and declaration output. Kept as a string because the decorators
 * are only analyzed, never executed.
 */
export const KITCHEN_SINK_SOURCE = `
class Address {
  street = '';
}

class Widget {}
class Gadget {}

@Builder
@Validate(z.object({ name: z.string().min(1) }))
class Order {
  name: string;
  @Singular roles: string[];
  @Singular('tagItem') tags: string[];
  @BuilderDefault priority: number = 1;
}

@Data
class Account {
  readonly id: string;
  owner: string;
  @ToStringExclude secret: string;
  @EqualsExclude cache?: string;
}

@Value
class Money {
  amount: number;
  currency: string;
}

@ToString
@Equals
class Point {
  x: number;
  @EqualsExclude label: string;
}

@With
@Accessors({ chain: true })
class Settings {
  @Getter @Setter theme: string;
  @With locale: string;
}

@FieldDefaults({ level: 'private', makeFinal: true })
@Data
class Frozen {
  value: string;
}

class Proxyish {
  @Delegate('push', 'pop') items: string[] = [];
}

@TemplateMethod({ template: 'run', steps: ['open', 'close'] })
class Job {
  @Hook() open(): void {}
  @Hook({ name: 'close' }) finish(): void {}
}

@AbstractFactory({ products: ['Widget', 'Gadget'] })
class UiFactory {}

@Visitable
class Leaf {}

@Serializable
class Profile {
  @Serializable.Alias('display_name') displayName: string;
  @Serializable.Transform({ serialize: (v: Date) => v.toISOString() }) joined: Date;
  @Serializable.Ignore token: string;
}

@AllArgsConstructor
@NoArgsConstructor({ staticName: 'empty', force: true })
@RequiredArgsConstructor({ staticName: 'of' })
class Customer {
  readonly id: string;
  @NonNull email: string;
  nickname?: string;
  visits: number = 0;
  address: Address = new Address();
}

@State
@Memento
@Observable
@ChainOfResponsibility
@Iterable
class Workflow {}

@Composite
class Tree {}

@Wraps(Workflow)
class Decorated {}
`;
