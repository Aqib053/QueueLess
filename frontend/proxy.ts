import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isStaffRoute = createRouteMatcher(["/setup(.*)", "/host(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (isStaffRoute(req)) {
    const signInUrl = new URL("/sign-in", req.url).toString();
    await auth.protect({
      unauthenticatedUrl: signInUrl,
    });
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|pdf|zip)).*)",
    "/(api|trpc)(.*)",
  ],
};
