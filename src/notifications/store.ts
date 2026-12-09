import { create } from "zustand";
export const useNotice = create<{ message: string | null; sequence: number }>(
  () => ({
    message: null,
    sequence: 0,
  }),
);
export function notify(message: string) {
  useNotice.setState((previous) => ({
    message,
    sequence: previous.sequence + 1,
  }));
}
export function dismissNotice() {
  useNotice.setState({ message: null });
}
