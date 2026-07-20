import { useSyncExternalStore } from 'react'
import { subscribe, getDb } from './store.js'

// Re-renderiza qualquer componente quando o "banco" muda.
// Garante a regra: toda mutação recarrega os dados do painel.
export function useDb() {
  return useSyncExternalStore(subscribe, getDb)
}
