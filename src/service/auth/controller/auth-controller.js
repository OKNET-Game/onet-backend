import * as repo from "../repositories/auth-repository.js";

const sessionPayload = (session) => ({
  access_token: session.access_token,
  refresh_token: session.refresh_token,
  expires_at: session.expires_at,
});

const authResponse = async (user, session) => {
  const profile = await repo.findProfile(user.id);
  return {
    session: sessionPayload(session),
    user: { id: user.id, email: user.email },
    has_profile: !!profile,
    profile,
  };
};

export const verify = async (req, res) => {
  try {
    const { user, session } = await repo.signInWithGoogleIdToken(
      req.body.id_token,
    );
    res.json(await authResponse(user, session));
  } catch {
    res.status(401).json({ error: "invalid_token" });
  }
};

export const register = async (req, res) => {
  try {
    const { user, session } = await repo.signUpWithEmail(
      req.body.email,
      req.body.password,
    );
    res.status(201).json({
      needs_email_confirmation: !session,
      session: session ? sessionPayload(session) : null,
      user: { id: user.id, email: user.email },
    });
  } catch (err) {
    if (err.code === "weak_password")
      return res.status(400).json({ error: "weak_password" });
    res
      .status(err.status === 429 ? 429 : 400)
      .json({ error: "register_failed" });
  }
};

export const login = async (req, res) => {
  const { identifier, password } = req.body;
  try {
    const email = identifier.includes("@")
      ? identifier
      : await repo.findEmailByNickname(identifier);
    if (!email) return res.status(401).json({ error: "invalid_credentials" });

    const { user, session } = await repo.signInWithPassword(email, password);
    res.json(await authResponse(user, session));
  } catch (err) {
    console.log(err);
    console.error("LOGIN ERROR:", err);
    if (err.code === "email_not_confirmed")
      return res.status(403).json({ error: "email_not_confirmed" });
    res.status(401).json({ error: "invalid_credentials" });
  }
};

export const refresh = async (req, res) => {
  try {
    const { session } = await repo.refreshSession(req.body.refresh_token);
    res.json({ session: sessionPayload(session) });
  } catch {
    res.status(401).json({ error: "invalid_refresh_token" });
  }
};

export const forgotPassword = async (req, res) => {
  await repo.sendPasswordReset(req.body.email).catch(() => {});
  res.status(202).json({ ok: true });
};

export const logout = async (req, res, next) => {
  try {
    await repo.signOut(req.accessToken);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
};
