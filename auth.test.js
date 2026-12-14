import {test, expect } from "@jest/globals"
import {getTokenFromHeader} from "./auth.js";

describe("getTokenFromHeader", () => {
    describe("when header is empty", () => {
        test("Return null, when header is empty", async () => {
            const header = undefined

            const token = getTokenFromHeader(header)

            expect(token).toBeNull()
        })
    })

    describe("when header exist", () => {
        test("Get token from header", async () => {
            const header = "Bearer abc.def.ghi"

            const token = getTokenFromHeader(header)

            expect(token).toBe("abc.def.ghi")
        })

        test("but header is invalid", async () => {
            const header = "Basic abc.def.ghi"
            const token = getTokenFromHeader(header)
            expect(token).toBeNull()
        })

        test("but `Bearer` is empty", async () => {
            const header = "abc.def.ghi"
            const token = getTokenFromHeader(header)
            expect(token).toBeNull()
        })
    })
})