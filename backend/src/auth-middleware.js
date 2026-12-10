import { databasePool } from "./database.js";

export async function requireUser(request, response, next) {
  if (!request.session?.userId) {
    response.status(401).json({
      success: false,
      error: "Authentication is required.",
    });
    return;
  }

  try {
    const result = await databasePool.query(
      `SELECT user_row.id, user_row.name, user_row.role,
              user_row.shop_id, shop.shop_name
       FROM public.users AS user_row
       JOIN public.shops AS shop ON shop.shop_id = user_row.shop_id
       WHERE user_row.id = $1`,
      [request.session.userId],
    );
    const user = result.rows[0];

    if (!user) {
      request.session.destroy((error) => {
        if (error) {
          next(error);
          return;
        }
        response.clearCookie("smartstock.sid", {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
        });
        response.status(401).json({
          success: false,
          error: "Authentication is required.",
        });
      });
      return;
    }

    request.authUser = user;
    next();
  } catch (error) {
    next(error);
  }
}
