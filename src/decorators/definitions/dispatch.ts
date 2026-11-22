import type { AnyClass } from '../../legacy/decorate.js';

/** Legacy decorator for a class or a method; TypeScript passes a descriptor only to members. */
export function legacyClassOrMethod(
  classDecorator: ClassDecorator,
  methodDecorator: MethodDecorator,
): ClassDecorator & MethodDecorator {
  return ((target: object, propertyKey?: string | symbol, descriptor?: PropertyDescriptor) =>
    propertyKey !== undefined && descriptor !== undefined
      ? methodDecorator(target, propertyKey, descriptor)
      : classDecorator(target as AnyClass)) as ClassDecorator & MethodDecorator;
}

/** Legacy decorator for a class or a field. */
export function legacyClassOrField(
  classDecorator: ClassDecorator,
  fieldDecorator: PropertyDecorator,
): ClassDecorator & PropertyDecorator {
  return ((target: object, propertyKey?: string | symbol) =>
    propertyKey === undefined
      ? classDecorator(target as AnyClass)
      : fieldDecorator(target, propertyKey)) as ClassDecorator & PropertyDecorator;
}

/** Stage 3 decorator for a class or a member, dispatched on `context.kind`. */
export function stage3ClassOrMember<MemberContext extends DecoratorContext>(
  classDecorator: (value: AnyClass, context: ClassDecoratorContext) => unknown,
  memberDecorator: (value: never, context: MemberContext) => unknown,
): (value: unknown, context: ClassDecoratorContext | MemberContext) => unknown {
  return function decorator(value, context) {
    return context.kind === 'class'
      ? classDecorator(value as AnyClass, context as ClassDecoratorContext)
      : memberDecorator(value as never, context as MemberContext);
  };
}
