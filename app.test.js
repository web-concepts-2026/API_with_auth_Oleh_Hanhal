import {describe, test, expect, beforeEach, afterEach, jest } from "@jest/globals"
import {buildApp} from "./app.js";
import {createPayload, signToken} from "./jwt.js";

// `cookie` is ESM-only and Jest (on Node < 24.9) cannot require() it from inside
// light-my-request (used by app.inject). We don't send cookies, so a stub is enough.
jest.mock("cookie", () => ({ stringifySetCookie: () => "" }))

const config = {
    jwtSecret: "test-secret",
    userLogin: "admin",
    userPassword: "1234",
    externalApiUrl: "https://external.test/api/products",
}

const now = () => Math.floor(Date.now() / 1000)
const validToken = () => signToken(createPayload("admin", now()), config.jwtSecret)
const bearer = (token) => ({ authorization: `Bearer ${token}` })

describe("app", () => {
    const originalFetch = globalThis.fetch
    let app

    beforeEach(async () => {
        jest.spyOn(console, "log").mockImplementation(() => {})
        globalThis.fetch = jest.fn()
        app = buildApp(config)
        await app.ready()
    })

    afterEach(async () => {
        await app.close()
        globalThis.fetch = originalFetch
        jest.restoreAllMocks()
    })

    describe("POST /auth", () => {
        test("returns a token for correct credentials", async () => {
            const response = await app.inject({
                method: "POST",
                url: "/auth",
                payload: { login: "admin", password: "1234" },
            })

            const { token } = response.json()
            const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString())
            expect(response.statusCode).toBe(200)
            expect(payload.login).toBe("admin")
            expect(payload.exp - payload.iat).toBe(900)
        })

        test("returns 401 for wrong credentials", async () => {
            const payloads = [
                { login: "admin", password: "wrong" },
                { login: "wrong", password: "1234" },
                {},
            ]

            for (const payload of payloads) {
                const response = await app.inject({ method: "POST", url: "/auth", payload })
                expect(response.statusCode).toBe(401)
            }
        })

        test("returns 401 when there is no body", async () => {
            const response = await app.inject({ method: "POST", url: "/auth" })

            expect(response.statusCode).toBe(401)
        })
    })

    describe("GET /api/products", () => {
        test("returns external data and forwards query params", async () => {
            const data = { data: [{ id: 1 }], pagination: { page: 2, totalPages: 6 } }
            globalThis.fetch.mockResolvedValue({ ok: true, json: async () => data })

            const response = await app.inject({
                method: "GET",
                url: "/api/products?page=2&limit=10",
                headers: bearer(validToken()),
            })

            const calledUrl = new URL(globalThis.fetch.mock.calls[0][0])
            expect(response.statusCode).toBe(200)
            expect(response.json()).toEqual(data)
            expect(calledUrl.searchParams.get("page")).toBe("2")
            expect(calledUrl.searchParams.get("limit")).toBe("10")
        })

        test("returns 502 when the external API returns an error", async () => {
            globalThis.fetch.mockResolvedValue({ ok: false, status: 500 })

            const response = await app.inject({
                method: "GET",
                url: "/api/products",
                headers: bearer(validToken()),
            })

            expect(response.statusCode).toBe(502)
            expect(response.json().message).toBeDefined()
        })

        test("returns 502 when the external API is unavailable", async () => {
            globalThis.fetch.mockRejectedValue(new TypeError("fetch failed"))

            const response = await app.inject({
                method: "GET",
                url: "/api/products",
                headers: bearer(validToken()),
            })

            expect(response.statusCode).toBe(502)
        })
    })

    describe("token verification", () => {
        test("returns 401 and does not call the external API for bad tokens", async () => {
            const expired = signToken(createPayload("admin", now() - 3600), config.jwtSecret)
            const wrongSecret = signToken(createPayload("admin", now()), "other-secret")

            const headersList = [
                {},
                { authorization: "Basic abc" },
                { authorization: "Bearer" },
                bearer("not-a-jwt"),
                bearer(wrongSecret),
                bearer(expired),
            ]

            for (const headers of headersList) {
                const response = await app.inject({ method: "GET", url: "/api/products", headers })

                expect(response.statusCode).toBe(401)
                expect(response.json().message).toBeDefined()
            }
            expect(globalThis.fetch).not.toHaveBeenCalled()
        })

        test("sends WWW-Authenticate header with 401", async () => {
            const response = await app.inject({ method: "GET", url: "/api/products" })

            expect(response.headers["www-authenticate"]).toBe("Bearer")
        })
    })
})
