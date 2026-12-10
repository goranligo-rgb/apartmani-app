type SendMailInput = {
  to: string;
  subject: string;
  html: string;
  headers?: Record<string, string>; // npr. List-Unsubscribe
};

export async function sendMail({ to, subject, html, headers }: SendMailInput) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM || "Apartmani <onboarding@resend.dev>";

  if (!apiKey) {
    return {
      ok: false,
      error: "Nedostaje RESEND_API_KEY u .env datoteci.",
    };
  }

  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to,
        subject,
        html,
        ...(headers ? { headers } : {}),
      }),
    });
  } catch (err) {
    // Mrežna greška — vrati rezultat umjesto iznimke (pozivatelj upisuje GRESKA).
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }

  if (!response.ok) {
    const text = await response.text();

    return {
      ok: false,
      error: text,
    };
  }

  const data = await response.json();

  return {
    ok: true,
    id: data?.id || null,
  };
}
