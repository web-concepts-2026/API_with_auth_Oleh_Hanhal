export class ResponseFacade {
    constructor(reply) {
        this.reply = reply;
    }

    ok(data) {
        return this.reply.code(200).send(data);
    }

    created(data) {
        return this.reply.code(201).send(data);
    }

    badRequest(message) {
        return this.reply.code(400).send({message});
    }

    unauthorized(message) {
        return this.reply.code(401).header("WWW-Authenticate", "Bearer").send({message});
    }

    notFound(message) {
        return this.reply.code(404).send({message});
    }

    badGateway(message) {
        return this.reply.code(502).send({message});
    }
}
