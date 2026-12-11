// Envoi d'e-mails depuis le serveur du site (alerte de nouvelle connexion).
// Deux fournisseurs possibles, choisis selon les variables d'environnement Vercel :
//  1. SMTP (par exemple Gmail avec un « mot de passe d'application ») : SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS
//  2. Resend (quand le site aura son nom de domaine vérifié) : RESEND_API_KEY + MAIL_FROM
// MAIL_FROM est facultatif avec SMTP (par défaut : « Hurry Fashion <SMTP_USER> »).
// Sans aucune de ces variables, rien n'est envoyé et rien ne plante.
import { BRAND_NAME } from "@/lib/site";

export type Mail = { to: string; subject: string; html: string; text: string };

export function mailerConfigured(): boolean {
  const e = process.env;
  return Boolean((e.SMTP_HOST && e.SMTP_USER && e.SMTP_PASS) || (e.RESEND_API_KEY && e.MAIL_FROM));
}

export type MailStatus = "sent" | "not_configured" | "failed_auth" | "failed_network" | "failed_other";

/** Remet le message au fournisseur et dit ce qui s'est passé (sans détail technique). Ne lève jamais d'erreur. */
export async function sendMail(mail: Mail): Promise<MailStatus> {
  const e = process.env;
  try {
    if (e.SMTP_HOST && e.SMTP_USER && e.SMTP_PASS) {
      const nodemailer = (await import("nodemailer")).default;
      const port = Number(e.SMTP_PORT || 465);
      const transport = nodemailer.createTransport({
        host: e.SMTP_HOST,
        port,
        secure: port === 465, // 465 : connexion chiffrée d'emblée ; 587 : chiffrement négocié (STARTTLS)
        requireTLS: port !== 465,
        auth: { user: e.SMTP_USER, pass: e.SMTP_PASS },
        connectionTimeout: 8000,
        socketTimeout: 12000,
      });
      await transport.sendMail({
        from: e.MAIL_FROM || { name: BRAND_NAME, address: e.SMTP_USER },
        to: mail.to,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
      });
      return "sent";
    }
    if (e.RESEND_API_KEY && e.MAIL_FROM) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${e.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: e.MAIL_FROM, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text }),
      });
      return res.ok ? "sent" : res.status === 401 || res.status === 403 ? "failed_auth" : "failed_other";
    }
    return "not_configured";
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[mailer] envoi impossible :", msg);
    if (/535|auth|credential|username and password/i.test(msg)) return "failed_auth";
    if (/ETIMEDOUT|ECONN|ENOTFOUND|EAI_AGAIN|timeout|socket/i.test(msg)) return "failed_network";
    return "failed_other";
  }
}
