import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    // Handle login pages
    if (path.endsWith("/login")) {
      if (token) {
        if (token.role === "RESTAURANT_MANAGER") return NextResponse.redirect(new URL("/restaurant", req.url));
      }
      return NextResponse.next();
    }

    // Restaurant Admin routes protection
    if (path.startsWith("/restaurant")) {
      if (token?.role !== "RESTAURANT_MANAGER") {
        return NextResponse.redirect(new URL("/login", req.url)); // Assuming fallback login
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
  matcher: ["/restaurant/:path*"],
};
