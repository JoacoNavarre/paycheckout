export type PayState =
  | { status: "idle" }
  | { status: "declined"; message: string }
  | { status: "invalid"; fieldErrors: Record<string, string[]> }
  | { status: "error"; message: string };

export const initialPayState: PayState = { status: "idle" };
