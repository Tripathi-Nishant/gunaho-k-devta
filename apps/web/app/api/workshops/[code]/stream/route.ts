import { getWorkshopByCode, toPublicWorkshop } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = await getWorkshopByCode(code);
  if (!workshop) {
    return new Response(JSON.stringify({ error: "WORKSHOP_NOT_FOUND" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();
  let lastSnapshot = "";

  const stream = new ReadableStream({
    start(controller) {
      const send = async () => {
        const current = await getWorkshopByCode(code);
        if (!current) return;
        const payload = JSON.stringify(toPublicWorkshop(current));
        if (payload !== lastSnapshot) {
          lastSnapshot = payload;
          controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
        }
      };

      void send();
      const interval = setInterval(() => {
        if (request.signal.aborted) {
          clearInterval(interval);
          controller.close();
          return;
        }
        void send().catch(() => {
          clearInterval(interval);
        });
      }, 1500);

      request.signal.addEventListener("abort", () => {
        clearInterval(interval);
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
