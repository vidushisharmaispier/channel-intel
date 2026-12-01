import { NextResponse, type NextRequest } from "next/server";

/**
 * Open by default: anyone with the link can view the dashboard.
 * Optional lock: set DASHBOARD_PASSWORD (Vercel > Settings > Environment Variables)
 * and the browser asks for that password (any username).
 * Every response also tells search engines not to index the site.
 */
export function middleware(request: NextRequest) {
  const password = process.env.DASHBOARD_PASSWORD;

  if (password) {
    const header = request.headers.get("authorization") ?? "";
    let ok = false;
    if (header.startsWith("Basic ")) {
      try {
        const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
        ok = decoded.slice(decoded.indexOf(":") + 1) === password;
      } catch {
        ok = false;
      }
    }
    if (!ok) {
      return new NextResponse("Password required.", {
        status: 401,
        headers: { "WWW-Authenticate": 'Basic realm="Channel Intel", charset="UTF-8"', "X-Robots-Tag": "noindex, nofollow" },
      });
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
