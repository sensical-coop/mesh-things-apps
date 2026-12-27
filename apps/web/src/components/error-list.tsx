import type { ReactElement } from "react";
import { ErrorCopy } from "@/components/error-copy";

export function ErrorList({ messages }: { messages: ReadonlyArray<string> }): ReactElement | null {
  return messages.length ? (
    <ErrorCopy>
      {messages.map((message) => (
        <p key={message}>{message}</p>
      ))}
    </ErrorCopy>
  ) : null;
}
