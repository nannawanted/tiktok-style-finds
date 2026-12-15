import { useEffect } from "react";
import { captureInvite } from "@/lib/invite";

/** Garde le pseudo du parrain si on arrive par un lien d'invitation (…?invite=pseudo). */
export function InviteCatcher() {
  useEffect(() => captureInvite(), []);
  return null;
}
