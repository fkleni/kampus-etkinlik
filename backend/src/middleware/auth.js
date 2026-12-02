import jwt from "jsonwebtoken";

function unauthorized(res) {
  return res
    .status(401)
    .json({ error: { message: "Invalid or missing token" } });
}

export function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return unauthorized(res);
  }

  const token = header.slice("Bearer ".length).trim();
  if (!token) return unauthorized(res);

  try {
    // verify (not decode): checks the signature and the expiry time
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub };
    next();
  } catch {
    return unauthorized(res);
  }
}