export interface ScheduledTask {
  tick(now: number): void;
}

/**
 * Singleton requestAnimationFrame scheduler shared across all active Particles instances
 * and viewport bursts. Automatically starts on first task and cancels rAF when empty.
 */
export class Scheduler {
  private readonly tasks = new Set<ScheduledTask>();
  private rafId: number | null = null;

  private readonly loop = (now: number): void => {
    this.rafId = null;
    if (this.tasks.size === 0) {
      return;
    }

    const snapshot = Array.from(this.tasks);
    for (let i = 0; i < snapshot.length; i++) {
      const task = snapshot[i]!;
      if (this.tasks.has(task)) {
        task.tick(now);
      }
    }

    if (this.tasks.size > 0 && this.rafId === null) {
      this.scheduleNext();
    }
  };

  private scheduleNext(): void {
    const raf = globalThis.requestAnimationFrame;
    if (typeof raf === 'function') {
      this.rafId = raf(this.loop);
    }
  }

  add(task: ScheduledTask): void {
    const wasEmpty = this.tasks.size === 0;
    this.tasks.add(task);
    if (wasEmpty && this.rafId === null) {
      this.scheduleNext();
    }
  }

  remove(task: ScheduledTask): void {
    this.tasks.delete(task);
    if (this.tasks.size === 0 && this.rafId !== null) {
      const caf = globalThis.cancelAnimationFrame;
      if (typeof caf === 'function') {
        caf(this.rafId);
      }
      this.rafId = null;
    }
  }

  get size(): number {
    return this.tasks.size;
  }

  get active(): boolean {
    return this.rafId !== null;
  }
}

export const scheduler = new Scheduler();
