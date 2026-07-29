import { describe, expect, it, vi } from 'vitest'
import { createCardGestureHandlers } from '../../../src/composables/use-card-gestures'

describe('card gestures', () => {
  it('navega para análise anterior ao deslizar para a esquerda', () => {
    const previous = vi.fn()
    const handlers = createCardGestureHandlers({
      previous,
      next: vi.fn(),
      openSettings: vi.fn(),
    })

    handlers.pointerDown({ clientX: 200, clientY: 100 } as PointerEvent)
    handlers.pointerUp({ clientX: 120, clientY: 100 } as PointerEvent)

    expect(previous).toHaveBeenCalledOnce()
  })


  it('suprime o clique do card depois de um gesto horizontal', () => {
    const handlers = createCardGestureHandlers({ previous: vi.fn(), next: vi.fn(), openSettings: vi.fn() })

    handlers.pointerDown({ clientX: 200, clientY: 100 } as PointerEvent)
    handlers.pointerUp({ clientX: 120, clientY: 100 } as PointerEvent)

    expect(handlers.consumeClick()).toBe(true)
    expect(handlers.consumeClick()).toBe(false)
  })

  it('abre configurações após pressão prolongada', () => {
    vi.useFakeTimers()
    const openSettings = vi.fn()
    const handlers = createCardGestureHandlers({ previous: vi.fn(), next: vi.fn(), openSettings }, 550)

    handlers.pointerDown({ clientX: 100, clientY: 100 } as PointerEvent)
    vi.advanceTimersByTime(550)

    expect(openSettings).toHaveBeenCalledOnce()
    vi.useRealTimers()
  })
})
