import { NextResponse, type NextRequest } from "next/server";

/**
 * Simple password gate (HTTP Basic auth, any username).
 * - DASHBOARD_PASSWORD set: the browser asks for it once.
 * - Not set: open on your own PC (npm run dev), blocked in production.
 * Supabase login replaces this when the dashboard becomes the SaaS.
 */
export function middleware(request: NextRequest) {
  const password = process.env.DASHBOARD_PASSWORD;
  if (!password) {
    if (process.env.NODE_ENV === "production") {
      return new NextResponse(
        "The dashboard is locked: add DASHBOARD_PASSWORD=your-password to dashboard/.env.local, then restart it.",
        { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } },
      );
    }
    return NextResponse.next();
  }

  const header = request.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    try {
      const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
      const given = decoded.slice(decoded.indexOf(":") + 1);
      if (given === password) return NextResponse.next();
    } catch {
      // fall through to 401
    }
  }
  return new NextResponse("Password required.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Channel Intel", charset="UTF-8"' },
  });
}

export const config = {
  runtime: "nodejs",
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
