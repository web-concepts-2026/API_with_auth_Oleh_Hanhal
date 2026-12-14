export class GatewayError extends Error {}

export class ProductGateway {
    constructor(baseUrl) {
        this.baseUrl = baseUrl;
    }

    async getProducts(query) {
        const url = new URL(this.baseUrl);

        for (const [key, value] of Object.entries(query)) {
            for (const item of [value].flat()) {
                url.searchParams.append(key, item);
            }
        }

        let response;

        try {
            response = await fetch(url);
        } catch {
            throw new GatewayError("External API is unavailable");
        }

        if (!response.ok) {
            throw new GatewayError("External API returned an error");
        }

        try {
            return await response.json();
        } catch {
            throw new GatewayError("External API returned invalid data");
        }
    }
}
