/**
 * Singleton requestAnimationFrame scheduler shared across all active Particles instances
 * and viewport bursts. Automatically starts on first task and cancels rAF when empty.
 */
export class Scheduler {
    tasks = new Set();
    rafId = null;
    loop = (now) => {
        this.rafId = null;
        if (this.tasks.size === 0) {
            return;
        }
        const snapshot = Array.from(this.tasks);
        for (let i = 0; i < snapshot.length; i++) {
            const task = snapshot[i];
            if (this.tasks.has(task)) {
                task.tick(now);
            }
        }
        if (this.tasks.size > 0 && this.rafId === null) {
            this.scheduleNext();
        }
    };
    scheduleNext() {
        const raf = globalThis.requestAnimationFrame;
        if (typeof raf === 'function') {
            this.rafId = raf(this.loop);
        }
    }
    add(task) {
        const wasEmpty = this.tasks.size === 0;
        this.tasks.add(task);
        if (wasEmpty && this.rafId === null) {
            this.scheduleNext();
        }
    }
    remove(task) {
        this.tasks.delete(task);
        if (this.tasks.size === 0 && this.rafId !== null) {
            const caf = globalThis.cancelAnimationFrame;
            if (typeof caf === 'function') {
                caf(this.rafId);
            }
            this.rafId = null;
        }
    }
    get size() {
        return this.tasks.size;
    }
    get active() {
        return this.rafId !== null;
    }
}
export const scheduler = new Scheduler();
