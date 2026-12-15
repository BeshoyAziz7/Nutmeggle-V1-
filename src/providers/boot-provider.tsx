import { createContext, useContext, type ReactNode } from 'react';

const BootDoneContext = createContext(false);

export function BootProvider({ done, children }: { done: boolean; children: ReactNode }) {
  return <BootDoneContext value={done}>{children}</BootDoneContext>;
}

export function useBootDone() {
  return useContext(BootDoneContext);
}
