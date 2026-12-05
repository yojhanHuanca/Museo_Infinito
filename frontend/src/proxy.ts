import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  if (request.cookies.has("museo-session")) return NextResponse.next();

  const login = new URL("/iniciar-sesion", request.url);
  login.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/recorrido/:path*", "/salas/:path*", "/pieza/:path*", "/favoritos/:path*", "/suscripcion/:path*", "/admin/:path*"],
};
