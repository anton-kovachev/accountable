import { expect, test as base } from "@playwright/test";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1"]);

// The browser logs every response with an error status, including refusals a test is after.
const REFUSAL = /^Failed to load resource: the server responded with a status of (\d+)/;

/** Every test fails on a console error or a request that leaves the computer. */
export const test = base.extend<{ expectedRefusals: number[]; guard: void }>({
  // Statuses a test provokes on purpose, set with test.use.
  expectedRefusals: [[], { option: true }],
  guard: [
    async ({ context, expectedRefusals }, use) => {
      const problems: string[] = [];
      context.on("console", (message) => {
        if (message.type() !== "error") return;
        const status = REFUSAL.exec(message.text())?.[1];
        if (status && expectedRefusals.includes(Number(status))) return;
        problems.push(`Console error: ${message.text()}`);
      });
      context.on("weberror", (webError) => {
        problems.push(`Page error: ${webError.error().message}`);
      });
      context.on("request", (request) => {
        const url = new URL(request.url());
        if (url.protocol.startsWith("http") && !LOCAL_HOSTS.has(url.hostname)) {
          problems.push(`Outside request: ${url.href}`);
        }
      });

      await use();

      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
