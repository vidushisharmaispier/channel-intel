import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, dashboardPassword, safeEqual, sessionToken } from "@/lib/auth";

/**
 * Login guard. When DASHBOARD_PASSWORD is set (Vercel > Settings >
 * Environment Variables), every page needs a login first; visitors are sent
 * to /login. Without it, the dashboard is open to anyone with the link.
 * Every response tells search engines not to index the site.
 */
export function middleware(request: NextRequest) {
  const password = dashboardPassword();
  const { pathname, search } = request.nextUrl;
  const isLogin = pathname === "/login";

  if (password && pathname !== "/robots.txt") {
    const cookie = request.cookies.get(SESSION_COOKIE)?.value ?? "";
    const loggedIn = cookie !== "" && safeEqual(cookie, sessionToken(password));

    if (!loggedIn && !isLogin) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Log in first." }, { status: 401, headers: { "X-Robots-Tag": "noindex, nofollow" } });
      }
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.search = "";
      if (pathname !== "/") url.searchParams.set("next", pathname + search);
      return NextResponse.redirect(url);
    }
    if (loggedIn && isLogin) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  runtime: "nodejs",
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
