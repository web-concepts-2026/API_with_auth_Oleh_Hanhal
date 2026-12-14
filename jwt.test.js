import {describe, test, expect } from "@jest/globals"
import {createPayload, signToken, verifyToken} from "./jwt.js";

const SECRET = "test-secret"
const NOW = 1_700_000_000

describe("createPayload", () => {
    test("contains login, iat and exp (15 minutes)", () => {
        const payload = createPayload("admin", NOW)

        expect(payload).toEqual({ login: "admin", iat: NOW, exp: NOW + 900 })
    })
})

describe("signToken", () => {
    test("returns the same token for the same input", () => {
        const payload = createPayload("admin", NOW)

        expect(signToken(payload, SECRET)).toBe(signToken(payload, SECRET))
    })

    test("returns a token with three parts", () => {
        const token = signToken(createPayload("admin", NOW), SECRET)

        expect(token.split(".")).toHaveLength(3)
    })
})

describe("verifyToken", () => {
    test("returns payload of a valid token", () => {
        const payload = createPayload("admin", NOW)
        const token = signToken(payload, SECRET)

        const result = verifyToken(token, SECRET, NOW + 10)

        expect(result).toEqual(payload)
    })

    test("accepts the token one second before exp", () => {
        const token = signToken(createPayload("admin", NOW), SECRET)

        expect(() => verifyToken(token, SECRET, NOW + 899)).not.toThrow()
    })

    test("throws when the token is expired", () => {
        const token = signToken(createPayload("admin", NOW), SECRET)

        expect(() => verifyToken(token, SECRET, NOW + 900)).toThrow()
        expect(() => verifyToken(token, SECRET, NOW + 5000)).toThrow()
    })

    test("throws when the secret is wrong", () => {
        const token = signToken(createPayload("admin", NOW), SECRET)

        expect(() => verifyToken(token, "other-secret", NOW)).toThrow()
    })

    test("throws when the payload was tampered with", () => {
        const token = signToken(createPayload("admin", NOW), SECRET)
        const [header, , signature] = token.split(".")
        const evil = Buffer.from(
            JSON.stringify({ login: "root", iat: NOW, exp: NOW + 900 })
        ).toString("base64url")

        expect(() => verifyToken(`${header}.${evil}.${signature}`, SECRET, NOW)).toThrow()
    })

    test("throws when the token is malformed", () => {
        const badTokens = ["", "abc", "a.b", "a.b.c", "a.b.c.d", undefined, null]

        for (const token of badTokens) {
            expect(() => verifyToken(token, SECRET, NOW)).toThrow()
        }
    })

    test("throws when the token has no exp", () => {
        const token = signToken({ login: "admin", iat: NOW }, SECRET)

        expect(() => verifyToken(token, SECRET, NOW)).toThrow()
    })
})
