import type { InjectionKey } from 'vue'

export const expandReadMoreKey: InjectionKey<() => void> = Symbol('expandReadMore')
