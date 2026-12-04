import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import {
  StreamingResponse,
  type StreamingResponseStatus,
} from "@/components/agents/streaming-response";

function mount(element: HTMLElement) {
  const root = createRoot(element);

  return (content: string, status: StreamingResponseStatus): void => {
    // The optimizer measures the scroll container immediately after this call.
    flushSync(() => {
      root.render(
        <StreamingResponse
          status={status}
          showActions={false}
          announce={false}
          className="optimizer-response-surface"
          contentClassName="optimizer-response-text"
        >
          {content}
        </StreamingResponse>,
      );
    });
  };
}

declare global {
  interface Window {
    PromptFieldResponse: { mount: typeof mount };
  }
}

window.PromptFieldResponse = { mount };
