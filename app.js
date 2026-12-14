import Fastify from "fastify";
import { getTokenFromHeader, withTokenLogging } from "./auth.js";
import { createPayload, signToken, verifyToken } from "./jwt.js";
import { IoCContainer } from "./container.js";
import { ResponseFacade } from "./response.js";
import { ProductGateway } from "./gateway.js";

const nowInSeconds = () => Math.floor(Date.now() / 1000);

function isApiUrl(url) {
    const pathname = url.split("?")[0];
    return pathname === "/api" || pathname.startsWith("/api/");
}

export function buildApp(config, options = {}) {
    const { jwtSecret, userLogin, userPassword, externalApiUrl } = config;
    const createToken = withTokenLogging(signToken);

    const fastify = Fastify(options);

    const container = IoCContainer.getInstance();
    container.register("productGateway", () => new ProductGateway(externalApiUrl));

    // token verification for every /api/* route
    fastify.addHook("onRequest", async (request, reply) => {
        if (!isApiUrl(request.url)) {
            return;
        }

        const token = getTokenFromHeader(request.headers.authorization);

        if (!token) {
            return new ResponseFacade(reply).unauthorized("Token is required");
        }

        try {
            request.user = verifyToken(token, jwtSecret, nowInSeconds());
        } catch (error) {
            return new ResponseFacade(reply).unauthorized("Token is invalid or expired");
        }
    });

    fastify.post("/auth", async (request, reply) => {
        const { login, password } = request.body ?? {};

        if (login !== userLogin || password !== userPassword || !login || !password) {
            return new ResponseFacade(reply).unauthorized("Invalid credentials");
        }

        const token = createToken(createPayload(login, nowInSeconds()), jwtSecret);

        return new ResponseFacade(reply).ok({ token });
    });

    // API gateway
    fastify.get("/api/products", async (request, reply) => {
        const gateway = container.resolve("productGateway");

        try {
            return await gateway.getProducts(request.query);
        } catch (error) {
            request.log.error(error);
            return new ResponseFacade(reply).badGateway(error.message);
        }
    });

    return fastify;
}
