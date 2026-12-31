// Loaded only by the browser tests. It answers for Google's token address, so no real account is used.
const real = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  if (String(input?.url ?? input) !== "https://oauth2.googleapis.com/token") return real(input, init);
  // The test puts the nonce and the person into the code.
  const [nonce, sub] = new URLSearchParams(String(init.body)).get("code").split("~");
  const claims = { iss: "https://accounts.google.com", aud: process.env.GOOGLE_CLIENT_ID, exp: Date.now() / 1000 + 300, nonce, sub };
  return Response.json({ id_token: `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.x` });
};
