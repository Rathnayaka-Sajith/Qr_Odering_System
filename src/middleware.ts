import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    // Handle login pages
    if (path.endsWith("/login")) {
      if (token) {
        if (token.role === "SUPER_ADMIN") return NextResponse.redirect(new URL("/super-admin", req.url));
        if (token.role === "RESTAURANT_MANAGER") return NextResponse.redirect(new URL("/restaurant", req.url));
      }
      return NextResponse.next();
    }

    // Super Admin routes protection
    if (path.startsWith("/super-admin")) {
      if (token?.role !== "SUPER_ADMIN") {
        return NextResponse.redirect(new URL("/super-admin/login", req.url));
      }
    }

    // Restaurant Admin routes protection
    if (path.startsWith("/restaurant")) {
      if (token?.role !== "RESTAURANT_MANAGER") {
        return NextResponse.redirect(new URL("/super-admin/login", req.url));
      }

      // Force password change on first login
      if (token.mustChangePassword && path !== "/restaurant/change-password") {
        return NextResponse.redirect(new URL("/restaurant/change-password", req.url));
      }
    }

    return NextResponse.next();
  },
  {
    pages: {
      signIn: "/super-admin/login",
    },
    callbacks: {
      authorized: ({ req, token }) => {
        const path = req.nextUrl.pathname;
        if (path.endsWith("/login")) {
          return true;
        }
        return !!token;
      },
    },
  }
);

export const config = {
  matcher: ["/super-admin/:path*", "/restaurant/:path*"],
};
