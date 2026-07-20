import { defineMiddleware } from "astro:middleware";
import { supabase } from "./lib/supabase";

export const onRequest = defineMiddleware(async (context, next) => {
  const pathname = context.url.pathname;

  const publicRoutes = ["/login", "/register"];
  const isPublicRoute = publicRoutes.includes(pathname);
  const isSuperAdminRoute = pathname.startsWith("/superadmin");

  if (isPublicRoute) {
    return next();
  }

  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return context.redirect("/login");
  }

  if (isSuperAdminRoute) {
    context.locals.session = session;
    return next();
  }

  const idNegocio = session.user.user_metadata?.id_negocio;

  if (!idNegocio) {
    return context.redirect("/register");
  }

  context.locals.idNegocio = idNegocio;
  context.locals.session = session;
  context.locals.userId = session.user.id;

  return next();
});
