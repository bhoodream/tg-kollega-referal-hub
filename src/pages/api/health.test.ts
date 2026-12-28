// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { APIContext } from "astro";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import * as healthRoute from "./health";

const { GET } = healthRoute;

const requestContext = (url: string): APIContext => {
  const request = new Request(url);
  return { request, url: new URL(request.url) } as unknown as APIContext;
};

describe("GET /api/health", () => {
  it("returns 200 with status ok", async () => {
    const response = await GET(requestContext("http://localhost/api/health"));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
  });

  it("returns 200 json for an unauthenticated HTTP GET through Astro", async () => {
    const container = await AstroContainer.create();
    const response = await container.renderToResponse(
      healthRoute as unknown as Parameters<
        AstroContainer["renderToResponse"]
      >[0],
      {
        routeType: "endpoint",
        request: new Request("http://localhost/api/health", { method: "GET" }),
      },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/json");
    expect(await response.json()).toEqual({ status: "ok" });
  });
});
