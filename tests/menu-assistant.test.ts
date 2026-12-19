import { test } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../src/app/api/menu-assistant/route.ts";

test("menu assistant validates input and safely parses text-and-photo drafts", async () => {
  const env = {
    demo: process.env.NEXT_PUBLIC_DEMO_MODE,
    enabled: process.env.JAM_MENU_AI,
    key: process.env.OPENAI_API_KEY,
  };
  const originalFetch = globalThis.fetch;
  process.env.NEXT_PUBLIC_DEMO_MODE = "true";
  process.env.JAM_MENU_AI = "true";
  process.env.OPENAI_API_KEY = "test-key";
  let sentBody = "";
  globalThis.fetch = async (_url, init) => {
    sentBody = String(init?.body || "");
    return Response.json({
      output: [
        {
          type: "message",
          content: [
            {
              type: "output_text",
              text: JSON.stringify({
                items: [
                  {
                    name: "لاته",
                    description: "با شیر تازه",
                    price_toman: 95000,
                  },
                ],
              }),
            },
          ],
        },
      ],
    });
  };
  const makeRequest = (body: unknown) =>
    new Request("http://localhost/api/menu-assistant", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

  try {
    const bad = await POST(
      makeRequest({ title: "کافه", text: "", image: "https://example.com/menu.png" }),
    );
    assert.equal(bad.status, 400, "reject external image URLs and empty prompts");

    const response = await POST(
      makeRequest({
        title: "کافه نخل",
        text: "لاته ۹۵ هزار تومان",
        image: "data:image/jpeg;base64,ZmFrZQ==",
      }),
    );
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), [
      { name: "لاته", description: "با شیر تازه", price_toman: 95000 },
    ]);
    assert.match(sentBody, /input_image/);

    const limited = await POST(
      makeRequest({ title: "کافه", text: "لاته ۹۵ هزار تومان" }),
    );
    assert.equal(limited.status, 429, "preserve the five-second rate limit");
  } finally {
    globalThis.fetch = originalFetch;
    if (env.demo === undefined) delete process.env.NEXT_PUBLIC_DEMO_MODE;
    else process.env.NEXT_PUBLIC_DEMO_MODE = env.demo;
    if (env.enabled === undefined) delete process.env.JAM_MENU_AI;
    else process.env.JAM_MENU_AI = env.enabled;
    if (env.key === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = env.key;
  }
});
