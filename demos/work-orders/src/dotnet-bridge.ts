// Loads .NET WASM runtime dynamically (bypass bundler). Typed API. No external requests.

import type { CreateOrderPayload, DotnetApi, TransitionPayload } from './dotnet-types';

interface DotnetRuntime {
  readonly dotnet: {
    create(): Promise<{
      getAssemblyExports(name: string): Promise<unknown>;
      getConfig(): { mainAssemblyName: string };
    }>;
  };
}

let cached: Promise<DotnetApi> | null = null;

export function loadDotnet(): Promise<DotnetApi> {
  if (cached) return cached;
  cached = (async (): Promise<DotnetApi> => {
    const url = new URL('./_framework/dotnet.js', window.location.href).href;
    const { dotnet } = (await import(/* @vite-ignore */ url)) as DotnetRuntime;
    const { getAssemblyExports, getConfig } = await dotnet.create();
    const exportsRoot = (await getAssemblyExports(getConfig().mainAssemblyName)) as {
      WorkOrders?: { Wasm?: { Api?: DotnetApi } };
    };
    const api = exportsRoot.WorkOrders?.Wasm?.Api;
    if (!api) throw new Error('WorkOrders.Wasm Api exports not found');
    return api;
  })();
  cached.catch(() => {
    cached = null; // allow retry
  });
  return cached;
}

export type { CreateOrderPayload, TransitionPayload };
