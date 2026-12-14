import jwt from "jsonwebtoken";

export const TOKEN_TTL_SECONDS = 15 * 60;

export function createPayload(login, nowInSeconds) {
    return {
        login,
        iat: nowInSeconds,
        exp: nowInSeconds + TOKEN_TTL_SECONDS,
    };
}

export function signToken(payload, secret) {
    return jwt.sign(payload, secret, {algorithm: "HS256"});
}

export function verifyToken(token, secret, nowInSeconds) {
    const payload = jwt.verify(token, secret, {
        algorithms: ["HS256"],
        clockTimestamp: nowInSeconds,
    });

    if (typeof payload.exp !== "number") {
        throw new Error("Token has no expiration");
    }

    return payload;
}
