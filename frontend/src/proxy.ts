import { NextResponse, type NextRequest } from "next/server";

/** El museo es público: solo se pide sesión para comprar, ver entradas, favoritos, perfil y administración. */
export function proxy(request: NextRequest) {
  if (request.cookies.has("museo-session")) return NextResponse.next();
  const login = new URL("/iniciar-sesion", request.url);
  login.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/favoritos/:path*", "/mis-entradas/:path*", "/checkout/:path*", "/perfil/:path*", "/configuracion/:path*", "/admin/:path*"],
};
