import { ApiError, apiClient } from "@/lib/api-client";

describe("apiClient", () => {
  const answerWith = (response: Response) =>
    vi.spyOn(globalThis, "fetch").mockResolvedValue(response);

  it("reads JSON", async () => {
    const fetchMock = answerWith(Response.json([{ id: 1 }]));
    const { signal } = new AbortController();

    await expect(apiClient.get("/books?search=a", { signal })).resolves.toEqual([
      { id: 1 },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/books?search=a",
      expect.objectContaining({ method: "GET", signal, body: undefined }),
    );
  });

  it.each(["post", "patch"] as const)("sends JSON with %s", async (method) => {
    const fetchMock = answerWith(Response.json({ id: 1 }));

    await apiClient[method]("/books", { title: "React" });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/books",
      expect.objectContaining({
        method: method.toUpperCase(),
        headers: { "Content-Type": "application/json" },
        body: '{"title":"React"}',
      }),
    );
  });

  it("accepts an empty answer", async () => {
    answerWith(new Response(null, { status: 204 }));
    await expect(apiClient.delete("/books/1")).resolves.toBeUndefined();
  });

  it("throws an ApiError with the status when the server refuses", async () => {
    answerWith(new Response("no", { status: 404 }));
    const error = await apiClient.get("/books/9").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404 });
  });
});
