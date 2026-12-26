import { createElement, use, type ComponentType, type FunctionComponent } from 'react';

export type LazyPage<Props> = FunctionComponent<Props> & { preload: () => Promise<unknown> };

export function lazyPage<Props extends object>(
  load: () => Promise<ComponentType<Props>>,
): LazyPage<Props> {
  let loaded: ComponentType<Props> | null = null;
  let loading: Promise<ComponentType<Props>> | null = null;

  const start = () => {
    loading ??= load().then((component) => (loaded = component));

    return loading;
  };

  const preload = async () => {
    try {
      await start();
    } catch (error) {
      loading = null;
      throw error;
    }
  };

  function Page(props: Props) {
    const Component = loaded ?? use(start());

    return createElement(Component, props);
  }

  return Object.assign(Page, { preload });
}
