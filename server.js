import path from "node:path";
import { fileURLToPath } from "node:url";
import fastifyStatic from "@fastify/static";
import { buildApp } from "./app.js";

process.loadEnvFile()

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const fastify = buildApp(
    {
        jwtSecret: process.env.JWT_SECRET,
        userLogin: process.env.USER_LOGIN,
        userPassword: process.env.USER_PASSWORD,
        externalApiUrl: process.env.EXTERNAL_API_URL,
    },
    { logger: true }
);

fastify.register(fastifyStatic, {
    root: path.join(__dirname, "public"),
    prefix: "/",
});

try {
    await fastify.listen({ port: 3000 });
} catch (err) {
    fastify.log.error(err);
    process.exit(1);
}
