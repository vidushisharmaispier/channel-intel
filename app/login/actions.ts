"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_MAX_AGE, dashboardPassword, safeEqual, safeNext, sessionToken } from "@/lib/auth";

export type LoginState = { error: string | null };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const password = dashboardPassword();
  const next = safeNext(form.get("next"));
  if (!password) redirect(next);

  const typed = String(form.get("password") ?? "");
  if (!typed) return { error: "Type the password to continue." };

  if (!safeEqual(typed, password)) {
    // A short pause makes guessing passwords slow.
    await new Promise((r) => setTimeout(r, 700));
    return { error: "That password isn't right. Check it and try again." };
  }

  (await cookies()).set(SESSION_COOKIE, sessionToken(password), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  redirect(next);
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
