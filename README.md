# API Gateway with JWT

A Fastify server that serves a plain HTML/CSS/JS page, logs users in with a JWT, and proxies product data from an external API.

## Requirements

- Node.js 20.12 or newer (tested on Node 22)

## Setup

1. Install dependencies:

   ```
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in the values:

   ```
   JWT_SECRET=
   USER_LOGIN=
   USER_PASSWORD=
   EXTERNAL_API_URL=
   ```

   - `JWT_SECRET` is the secret used to sign tokens.
   - `USER_LOGIN` and `USER_PASSWORD` are the only valid account.
   - `EXTERNAL_API_URL` is the address of the products API.

## Start the server

```
npm start
```

Then open http://localhost:3000/ in your browser and log in with `USER_LOGIN` and `USER_PASSWORD` from your `.env`.

## Run the tests

```
npm test
```

The tests need no running server and no network access.