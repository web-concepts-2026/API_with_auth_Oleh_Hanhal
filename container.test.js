import {describe, test, expect, beforeEach } from "@jest/globals"
import {IoCContainer} from "./container.js";

class MockClassA {}

class MockClassB {
    constructor(classA) {
        this.classA = classA;
    }
}

describe("IoCContainer", () => {

    beforeEach(() => {
        const container = IoCContainer.getInstance()
        container.register("Foo", () => new MockClassA())
    });

    test("returns the same instance", () => {
        const container1 = IoCContainer.getInstance()
        const container2 = IoCContainer.getInstance()

        expect(container1).toBe(container2)
    })

    test("registers the dependency and returns it", () => {
        const container = IoCContainer.getInstance()
        const dep = new MockClassA()

        container.register("Foo1", () => dep)
        const result = container.resolve("Foo1")

        expect(result).toBe(dep)
    })

    test("returns dep, which has dependencies itself", ()=> {
        const container = IoCContainer.getInstance()
        const dep = new MockClassB(container.resolve("Foo"));

        container.register("Foo2", () => dep)
        const result = container.resolve("Foo2")

        expect(result).toBe(dep)
    })

})