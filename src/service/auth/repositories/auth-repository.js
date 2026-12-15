import { newAnonClient, supabaseAdmin } from "../../../config/supabase.js";

export const signInWithGoogleIdToken = async (idToken) => {
  const { data, error } = await newAnonClient().auth.signInWithIdToken({
    provider: "google",
    token: idToken,
  });
  if (error) throw error;
  return data;
};

export const signUpWithEmail = async (email, password) => {
  const { data, error } = await newAnonClient().auth.signUp({
    email,
    password,
  });
  if (error) throw error;
  return data;
};

export const signInWithPassword = async (email, password) => {
  const { data, error } = await newAnonClient().auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return data;
};

export const refreshSession = async (refreshToken) => {
  const { data, error } = await newAnonClient().auth.refreshSession({
    refresh_token: refreshToken,
  });
  if (error) throw error;
  return data;
};

export const getUserByAccessToken = async (accessToken) => {
  const { data, error } = await newAnonClient().auth.getUser(accessToken);
  if (error) throw error;
  return data.user;
};

export const signOut = (accessToken) =>
  supabaseAdmin.auth.admin.signOut(accessToken, "local");

export const findProfile = async (userId) => {
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select(
      `
      id,
      nickname,
      leaderboard (
        total_score
      )
    `,
    )
    .eq("id", userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const totalScore = Array.isArray(data.leaderboard)
    ? (data.leaderboard[0]?.total_score ?? 0)
    : (data.leaderboard?.total_score ?? 0);

  return {
    id: data.id,
    nickname: data.nickname,
    total_score: totalScore,
  };
};

const escapeLike = (s) => s.replace(/[\\%_]/g, "\\$&");

export const findEmailByNickname = async (nickname) => {
  const { data: profile, error } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .ilike("nickname", escapeLike(nickname))
    .maybeSingle();
  if (error || !profile) return null;

  const { data } = await supabaseAdmin.auth.admin.getUserById(profile.id);
  return data?.user?.email ?? null;
};

export const sendPasswordReset = (email) =>
  newAnonClient().auth.resetPasswordForEmail(email, {
    redirectTo: process.env.PASSWORD_RESET_URL,
  });
