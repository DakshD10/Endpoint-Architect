import { redirect } from "next/navigation";

/**
 * Legacy route: redirect to Dashboard.
 */
export default function ApiConsoleRedirect() {
  redirect("/");
}
