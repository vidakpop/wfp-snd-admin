import { redirect } from "next/navigation";

/** The portal root redirects to the dashboard; sign-in lives at /sign-in. */
export default function Home() {
  redirect("/dashboard");
}
