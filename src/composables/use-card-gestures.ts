export interface GestureCallbacks {
  previous(): void
  next(): void
  openSettings(): void
}

export function createCardGestureHandlers(callbacks: GestureCallbacks, longPressMs = 550) {
  let startX = 0
  let startY = 0
  let timer: ReturnType<typeof setTimeout> | null = null
  let longPressTriggered = false
  let suppressClick = false

  const clear = (): void => {
    if (timer) clearTimeout(timer)
    timer = null
  }

  return {
    pointerDown(event: PointerEvent): void {
      startX = event.clientX
      startY = event.clientY
      longPressTriggered = false
      suppressClick = false
      clear()
      timer = setTimeout(() => {
        longPressTriggered = true
        suppressClick = true
        callbacks.openSettings()
      }, longPressMs)
    },
    pointerMove(event: PointerEvent): void {
      if (Math.abs(event.clientX - startX) > 12 || Math.abs(event.clientY - startY) > 12) clear()
    },
    pointerUp(event: PointerEvent): void {
      clear()
      if (longPressTriggered) return
      const delta = event.clientX - startX
      if (delta <= -50) {
        suppressClick = true
        callbacks.previous()
      }
      if (delta >= 50) {
        suppressClick = true
        callbacks.next()
      }
    },
    pointerCancel(): void {
      clear()
    },
    consumeClick(): boolean {
      const value = suppressClick
      suppressClick = false
      return value
    },
  }
}
