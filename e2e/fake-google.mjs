// Loaded only by the browser tests. Answers in place of Google's token address.
// A test code looks like "account.nonce".
const real = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  if (String(input) !== "https://oauth2.googleapis.com/token") return real(input, init);
  const [sub, nonce] = init.body.get("code").split(".");
  const claims = { iss: "https://accounts.google.com", aud: init.body.get("client_id"), exp: Math.floor(Date.now() / 1000) + 600, sub, nonce };
  return Response.json({ id_token: `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.x` });
};
