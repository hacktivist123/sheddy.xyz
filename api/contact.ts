const stamps = new Set(["Manchester bee", "Tram", "Moon"]);
const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function result(status: number) {
  return Response.json(
    { sent: status === 200 },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

export default {
  async fetch(request: Request) {
    if (request.method !== "POST") return result(405);
    const { headers } = request;
    if (headers.get("origin") !== new URL(request.url).origin)
      return result(403);
    if (headers.get("content-type")?.split(";")[0] !== "application/json")
      return result(415);
    const key = headers.get("idempotency-key");
    if (!key || !uuid.test(key)) return result(400);
    if (Number(headers.get("content-length")) > 8192) return result(413);

    const data = await request.json().catch(() => null);
    if (!data || data.website !== "" || !stamps.has(data.stamp))
      return result(400);
    const { name, email, message, stamp } = data;
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 70 ||
      /[\r\n]/.test(name) ||
      typeof email !== "string" ||
      email.length > 254 ||
      !/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(
        email,
      ) ||
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 600
    )
      return result(400);

    const { RESEND_API_KEY, CONTACT_FROM, CONTACT_TO } = process.env;
    if (!RESEND_API_KEY || !CONTACT_FROM || !CONTACT_TO) return result(503);

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + RESEND_API_KEY,
          "Content-Type": "application/json",
          "Idempotency-Key": "postcard/" + key,
        },
        body: JSON.stringify({
          from: CONTACT_FROM,
          to: [CONTACT_TO],
          reply_to: email,
          subject: "A postcard from sheddy.xyz",
          text:
            message.trim() +
            "\n\nFrom " +
            name.trim() +
            " <" +
            email +
            ">\nStamp: " +
            stamp,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok || !(await response.json()).id) return result(502);
      return result(200);
    } catch {
      return result(502);
    }
  },
};
