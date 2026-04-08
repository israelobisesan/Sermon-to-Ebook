// middleware.ts
// Protect routes that require authentication

export { default } from "next-auth/middleware"

// Protect these routes - user must be logged in
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/upload/:path*",
    "/processing/:path*",
    "/concepts/:path*",
    "/download/:path*",
  ]
}
