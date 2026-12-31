export const maxLabel = 220;
export const maxTasks = 300;
export const maxNote = 60000;
export const scenes = {
  studio: "Góc học tập",
  city: "Thành phố",
  rain: "Mưa đêm",
  dawn: "Bình minh",
  day: "Trời xanh",
};
export type Scene = keyof typeof scenes;
export type Task = { id: string; text: string; done: boolean };
export type Board = { tasks: Task[]; selected: string };
export type Removed = { task: Task; index: number }[];
export const readScene = (v: unknown): Scene =>
  typeof v === "string" && Object.hasOwn(scenes, v) ? (v as Scene) : "studio";
export function readBoard(value: unknown): Board {
  const raw = (value ?? {}) as Partial<Board>;
  const tasks: Task[] = [];
  const seen = new Set<string>();
  if (Array.isArray(raw.tasks)) {
    for (const task of raw.tasks.slice(0, maxTasks)) {
      if (
        !task ||
        typeof task.id !== "string" ||
        !/^[\w-]{1,80}$/.test(task.id) ||
        seen.has(task.id) ||
        typeof task.text !== "string"
      )
        continue;
      const text = task.text.trim().slice(0, maxLabel);
      if (!text) continue;
      seen.add(task.id);
      tasks.push({ id: task.id, text, done: task.done === true });
    }
  }
  return {
    tasks,
    selected:
      raw.selected && tasks.some((t) => t.id === raw.selected && !t.done)
        ? raw.selected
        : "",
  };
}
export function goal(board: Board) {
  return (
    board.tasks.find((t) => !t.done && t.id === board.selected) ??
    board.tasks.find((t) => !t.done)
  );
}
export type TaskAction =
  | { type: "add"; id: string; text: string }
  | { type: "rename"; id: string; text: string }
  | { type: "move"; id: string; delta: -1 | 1 }
  | { type: "check" | "pin" | "delete"; id: string }
  | { type: "clear" }
  | { type: "restore"; removed: Removed };
export function editBoard(board: Board, action: TaskAction): Board {
  const tasks = board.tasks.slice();
  if (action.type === "restore") {
    const selected = board.selected;
    for (const { task, index } of action.removed) {
      if (tasks.length >= maxTasks || tasks.some((t) => t.id === task.id))
        continue;
      tasks.splice(index, 0, task);
    }
    return { tasks, selected };
  }
  if (action.type === "clear")
    return { ...board, tasks: tasks.filter((t) => !t.done) };
  const i = tasks.findIndex((t) => t.id === action.id);
  if (action.type === "add") {
    const text = action.text.trim().slice(0, maxLabel);
    if (!text || i >= 0 || tasks.length >= maxTasks) return board;
    return {
      ...board,
      tasks: [...tasks, { text, id: action.id, done: false }],
    };
  }
  if (i < 0) return board;
  const task = tasks[i];
  let selected = board.selected;
  switch (action.type) {
    case "rename": {
      const text = action.text.trim().slice(0, maxLabel);
      if (!text || text === task.text) return board;
      tasks[i] = { ...task, text };
      break;
    }
    case "move": {
      const j = i + action.delta;
      if (j < 0 || j >= tasks.length) return board;
      [tasks[i], tasks[j]] = [tasks[j], tasks[i]];
      break;
    }
    case "pin":
      if (task.done) return board;
      selected = selected === task.id ? "" : task.id;
      break;
    case "check":
      tasks[i] = { ...task, done: !task.done };
      if (selected === task.id) selected = "";
      break;
    case "delete":
      tasks.splice(i, 1);
      if (selected === task.id) selected = "";
      break;
  }
  return { tasks, selected };
}
export function boardText(board: Board, note: string, day: string) {
  return [
    "# DevTune Focus · " + day,
    "",
    "## Việc cần làm",
    "",
    ...board.tasks.map(
      (t) =>
        "- [" + (t.done ? "x" : " ") + "] " + t.text.replace(/[\r\n]+/g, " "),
    ),
    "",
    "## Ghi chú",
    "",
    note,
    "",
  ].join("\n");
}
