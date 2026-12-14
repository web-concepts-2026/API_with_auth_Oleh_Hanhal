import {describe, test, expect, beforeEach, afterEach, jest } from "@jest/globals"
import {ProductGateway, GatewayError} from "./gateway.js";

describe("ProductGateway", () => {
    const originalFetch = globalThis.fetch
    let gateway

    beforeEach(() => {
        gateway = new ProductGateway("https://external.test/api/products")
    })

    afterEach(() => {
        globalThis.fetch = originalFetch
    })

    test("forwards query params and returns data", async () => {
        const data = { data: [{ id: 1 }], pagination: { page: 2, totalPages: 6 } }
        globalThis.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => data })

        const result = await gateway.getProducts({ page: "2", limit: "10", search: "test" })

        const calledUrl = new URL(globalThis.fetch.mock.calls[0][0])
        expect(result).toEqual(data)
        expect(globalThis.fetch).toHaveBeenCalledTimes(1)
        expect(calledUrl.origin + calledUrl.pathname).toBe("https://external.test/api/products")
        expect(calledUrl.searchParams.get("page")).toBe("2")
        expect(calledUrl.searchParams.get("limit")).toBe("10")
        expect(calledUrl.searchParams.get("search")).toBe("test")
    })

    test("throws GatewayError when the external API returns an error", async () => {
        globalThis.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 })

        await expect(gateway.getProducts({})).rejects.toThrow(GatewayError)
    })

    test("throws GatewayError when fetch fails", async () => {
        globalThis.fetch = jest.fn().mockRejectedValue(new TypeError("fetch failed"))

        await expect(gateway.getProducts({})).rejects.toThrow(GatewayError)
    })

    test("throws GatewayError when the response is not valid JSON", async () => {
        globalThis.fetch = jest.fn().mockResolvedValue({
            ok: true,
            json: async () => { throw new SyntaxError("Unexpected token") },
        })

        await expect(gateway.getProducts({})).rejects.toThrow(GatewayError)
    })
})
