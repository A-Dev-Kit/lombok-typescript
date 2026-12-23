import { defineConfig } from 'vitepress';

export default defineConfig({
  title: 'lombok-typescript',
  description: 'Lombok-like decorators and Gang-of-Four patterns for TypeScript',
  base: '/lombok-typescript/',
  vite: {
    build: {
      target: 'esnext',
    },
    esbuild: {
      target: 'esnext',
    },
  },
  themeConfig: {
    nav: [
      { text: 'Guide', link: '/guide/introduction' },
      { text: 'Decorators', link: '/decorators/overview' },
      { text: 'GitHub', link: 'https://github.com/A-Dev-Kit/lombok-typescript' },
    ],
    sidebar: [
      {
        text: 'Guide',
        items: [
          { text: 'Introduction', link: '/guide/introduction' },
          { text: 'Getting started', link: '/guide/getting-started' },
          { text: 'Architecture', link: '/guide/architecture' },
          { text: 'Configuration', link: '/guide/configuration' },
          { text: 'CLI', link: '/guide/cli' },
          { text: 'Writing a plugin', link: '/guide/writing-a-plugin' },
          { text: 'Migrating to v3', link: '/guide/migrating-to-v3' },
          { text: 'Migrating to v2', link: '/guide/migrating-to-v2' },
          { text: 'Examples', link: '/guide/examples' },
          { text: 'CommonJS and Serverless', link: '/guide/commonjs-and-serverless' },
          { text: 'NestJS integration', link: '/guide/nestjs-integration' },
          { text: 'Migration: Java Lombok', link: '/guide/migration-java-lombok' },
          { text: 'Migration: class-validator', link: '/guide/migration-class-validator' },
        ],
      },
      {
        text: 'Essentials',
        items: [
          { text: 'Overview', link: '/decorators/overview' },
          { text: '@Data', link: '/decorators/data' },
          { text: '@Builder', link: '/decorators/builder' },
          { text: '@NonNull', link: '/decorators/non-null' },
          { text: '@ToString', link: '/decorators/to-string' },
          { text: '@Singleton', link: '/decorators/singleton' },
          { text: '@Prototype', link: '/decorators/prototype' },
          { text: '@Factory', link: '/decorators/factory' },
          { text: '@Memoize', link: '/decorators/memoize' },
        ],
      },
      {
        text: 'Lombok-style',
        items: [
          { text: '@Value', link: '/decorators/value' },
          { text: '@With', link: '/decorators/with' },
          { text: '@Equals', link: '/decorators/equals' },
          { text: '@Getter / @Setter', link: '/decorators/getter-setter' },
          { text: '@Log', link: '/decorators/log' },
          { text: '@Accessors', link: '/decorators/accessors' },
          { text: '@UtilityClass', link: '/decorators/utility-class' },
          { text: '@FieldDefaults', link: '/decorators/field-defaults' },
          { text: '@Delegate', link: '/decorators/delegate' },
          { text: 'Cleanup', link: '/decorators/cleanup' },
          { text: 'ExtensionMethod', link: '/decorators/extension-method' },
          { text: 'AllArgsConstructor', link: '/decorators/all-args-constructor' },
          { text: 'NoArgsConstructor', link: '/decorators/no-args-constructor' },
          { text: 'RequiredArgsConstructor', link: '/decorators/required-args-constructor' },
        ],
      },
      {
        text: 'Behavioral patterns',
        items: [
          { text: '@Strategy', link: '/decorators/strategy' },
          { text: '@State / @Transition', link: '/decorators/state' },
          { text: '@Command', link: '/decorators/command' },
          { text: '@Memento', link: '/decorators/memento' },
          { text: '@Observable', link: '/decorators/observable' },
          { text: 'Observer adapters', link: '/decorators/observers-adapters' },
          { text: '@ChainOfResponsibility', link: '/decorators/chain-of-responsibility' },
          { text: '@Iterable', link: '/decorators/iterable' },
        ],
      },
      {
        text: 'Structural & creational patterns',
        items: [
          { text: '@Flyweight', link: '/decorators/flyweight' },
          { text: '@Pool', link: '/decorators/pool' },
          { text: '@Multiton', link: '/decorators/multiton' },
          { text: '@Proxy', link: '/decorators/proxy' },
          { text: '@Composite', link: '/decorators/composite' },
          { text: '@Wraps', link: '/decorators/wraps' },
          { text: '@TemplateMethod / @Hook', link: '/decorators/template-method' },
          { text: '@AbstractFactory', link: '/decorators/abstract-factory' },
          { text: '@Visitor / @Visitable', link: '/decorators/visitor' },
        ],
      },
      {
        text: 'Utilities',
        items: [
          { text: '@Retry', link: '/decorators/retry' },
          { text: '@Synchronized', link: '/decorators/synchronized' },
          { text: '@Debounce / @Throttle', link: '/decorators/debounce-throttle' },
          { text: '@Trace', link: '/decorators/trace' },
          { text: '@DeepFreeze', link: '/decorators/deep-freeze' },
          { text: '@Validate', link: '/decorators/validate' },
          { text: '@Serializable', link: '/decorators/serializable' },
        ],
      },
      {
        text: 'Marker decorators',
        items: [
          { text: '@Adapter', link: '/decorators/adapter' },
          { text: '@Bridge', link: '/decorators/bridge' },
          { text: '@Facade', link: '/decorators/facade' },
          { text: '@Mediator', link: '/decorators/mediator' },
          { text: '@Interpreter', link: '/decorators/interpreter' },
          { text: '@NullObject', link: '/decorators/null-object' },
        ],
      },
    ],
    socialLinks: [{ icon: 'github', link: 'https://github.com/A-Dev-Kit/lombok-typescript' }],
    editLink: {
      pattern: 'https://github.com/A-Dev-Kit/lombok-typescript/edit/main/docs-site/:path',
      text: 'Edit this page on GitHub',
    },
    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Copyright © A-Dev-Kit',
    },
    search: {
      provider: 'local',
    },
  },
});
