import * as React from "react";
import ChatClient from "./chat-client";

export default function ChatPage() {
  return (
    <React.Suspense
      fallback={
        <div className="h-screen flex flex-col overflow-hidden bg-background">
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <div className="text-center">
              <div className="w-8 h-8 mx-auto mb-3 bg-linear-to-r from-primary to-purple-600 rounded-full animate-pulse"></div>
              <div className="text-muted-foreground text-sm font-medium">
                Loading your workspace...
              </div>
            </div>
          </div>
        </div>
      }
    >
      <ChatClient />
    </React.Suspense>
  );
}
