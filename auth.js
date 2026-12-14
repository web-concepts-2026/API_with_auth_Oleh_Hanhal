export function getTokenFromHeader(header) {
    if (!header || !header.startsWith("Bearer ")) {
        return null;
    }

    return header.split(" ")[1];
}

export function withTokenLogging(sign) {
    return (payload, secret, options) => {
        const token = sign(payload, secret, options);
        console.log(`Token created for: ${payload.login}`);
        return token;
    }
}