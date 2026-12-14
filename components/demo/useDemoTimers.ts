import { useEffect, useRef } from "react";

type Task = {
  end: number;
  finish: (end: number) => void;
  timer?: ReturnType<typeof setTimeout>;
};

function schedule(task: Task, key: string, tasks: Map<string, Task>) {
  task.timer = setTimeout(() => {
    tasks.delete(key);
    task.finish(task.end);
  }, Math.max(0, task.end - Date.now()));
}

// Next can hide a route, clean up its effects, and later restore its state.
// Keep absolute deadlines with that state and resume only unfinished work.
export function useDemoTimers() {
  const pending = useRef(new Map<string, Task>());
  useEffect(() => {
    const tasks = pending.current;
    tasks.forEach(schedule);
    return () => tasks.forEach(({ timer }) => clearTimeout(timer));
  }, []);

  function start(key: string, duration: number, finish: Task["finish"]) {
    const tasks = pending.current;
    if (tasks.has(key)) return;
    const task = { end: Date.now() + duration, finish };
    tasks.set(key, task);
    schedule(task, key, tasks);
  }

  function cancel(key: string) {
    const tasks = pending.current;
    clearTimeout(tasks.get(key)?.timer);
    tasks.delete(key);
  }

  return { start, cancel };
}
