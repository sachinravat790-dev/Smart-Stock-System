import { Router } from "express";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { rateLimit } from "express-rate-limit";
import { config } from "./config.js";
import { databasePool } from "./database.js";
import { requireUser } from "./auth-middleware.js";
import { sectionForRole } from "./access.js";
import { recordStaffActivity } from "./staff-activity.js";
import { validateOwnerRegistration } from "./registration-validation.js";
import { validateStaffAccount } from "./staff-user-validation.js";
import { validateProfileUpdate } from "./profile-validation.js";

export const authRouter = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many login attempts. Please try again later.",
  },
});

const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many registration attempts. Please try again later.",
  },
});

const staffAccountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many staff account requests. Please try again later.",
  },
});
const timingHash = bcrypt.hashSync(randomBytes(32).toString("hex"), 12);

authRouter.post(
  "/register",
  registerLimiter,
  async (request, response, next) => {
    const validation = validateOwnerRegistration(request.body);
    if (!validation.valid) {
      response.status(400).json({ success: false, error: validation.error });
      return;
    }

    const {
      shop_name: shopName,
      name: normalizedName,
      email: normalizedEmail,
      password,
    } = validation.registration;
    const client = await databasePool.connect();

    try {
      await client.query("BEGIN");

      const existingUserResult = await client.query(
        `SELECT id
         FROM public.users
         WHERE email = $1
         LIMIT 1`,
        [normalizedEmail],
      );

      if (existingUserResult.rows.length > 0) {
        await client.query("ROLLBACK");

        response.status(409).json({
          success: false,
          error: "An account with this email already exists.",
        });
        return;
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const shopResult = await client.query(
        `INSERT INTO public.shops (shop_name)
         VALUES ($1)
         RETURNING shop_id`,
        [shopName],
      );
      const shopId = shopResult.rows[0].shop_id;

      const insertResult = await client.query(
        `INSERT INTO public.users
          (shop_id, name, email, password_hash, role)
         VALUES ($1, $2, $3, $4, 'owner')
         RETURNING id, name, role, shop_id`,
        [shopId, normalizedName, normalizedEmail, passwordHash],
      );

      await client.query("COMMIT");

      const user = insertResult.rows[0];

      await new Promise((resolve, reject) => {
        request.session.regenerate((error) => {
          if (error) reject(error);
          else resolve();
        });
      });

      request.session.userId = user.id;

      await new Promise((resolve, reject) => {
        request.session.save((error) => {
          if (error) reject(error);
          else resolve();
        });
      });

      await databasePool.query(
        `INSERT INTO public.staff_activities (shop_id, user_id, action_type)
         VALUES ($1, $2, 'LOGIN')`,
        [user.shop_id, user.id],
      );

      response.status(201).json({
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: normalizedEmail,
          role: user.role,
          shop_name: shopName,
          avatar_data: null,
        },
        redirectTo: "/owner/dashboard",
      });
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error(
          "Owner registration rollback failed:",
          rollbackError.code ?? rollbackError.name,
        );
      }

      if (error.code === "23505") {
        response.status(409).json({
          success: false,
          error: "An account with this email already exists.",
        });
        return;
      }

      next(error);
    } finally {
      client.release();
    }
  },
);

authRouter.post("/login", loginLimiter, async (request, response, next) => {
  try {
    const { email, password } = request.body ?? {};

    if (
      typeof email !== "string" ||
      email.length > 254 ||
      typeof password !== "string" ||
      password.length === 0 ||
      Buffer.byteLength(password) > 72
    ) {
      response.status(400).json({
        success: false,
        error: "Enter a valid email address and password.",
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      response.status(400).json({
        success: false,
        error: "Enter a valid email address and password.",
      });
      return;
    }

    const result = await databasePool.query(
      `SELECT user_row.id, user_row.name, user_row.email,
              user_row.password_hash, user_row.role, user_row.shop_id,
              user_row.avatar_data, user_row.created_at, shop.shop_name
       FROM public.users AS user_row
       JOIN public.shops AS shop ON shop.shop_id = user_row.shop_id
       WHERE user_row.email = $1`,
      [normalizedEmail],
    );
    const user = result.rows[0];

    const passwordMatches = await bcrypt.compare(
      password,
      user?.password_hash ?? timingHash,
    );

    if (!user || !passwordMatches) {
      response.status(401).json({
        success: false,
        error: "Email or password is incorrect.",
      });
      return;
    }

    await new Promise((resolve, reject) => {
      request.session.regenerate((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
    request.session.userId = user.id;

    await new Promise((resolve, reject) => {
      request.session.save((error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    await databasePool.query(
      `INSERT INTO public.staff_activities (shop_id, user_id, action_type)
       VALUES ($1, $2, 'LOGIN')`,
      [user.shop_id, user.id],
    );

    response.status(200).json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        shop_name: user.shop_name,
        avatar_data: user.avatar_data,
        created_at: user.created_at,
      },
      redirectTo: user.role === "owner" ? "/owner/dashboard" : "/staff/quick-sale",
    });
  } catch (error) {
    next(error);
  }
});

authRouter.get("/me", requireUser, async (request, response, next) => {
  try {
    const result = await databasePool.query(
      `SELECT email, avatar_data, created_at
       FROM public.users
       WHERE id = $1 AND shop_id = $2`,
      [request.authUser.id, request.authUser.shop_id],
    );
    const profile = result.rows[0];
    if (!profile) {
      response.status(401).json({
        success: false,
        error: "Authentication is required.",
      });
      return;
    }

    response.json({
      success: true,
      user: {
        id: request.authUser.id,
        name: request.authUser.name,
        email: profile.email,
        role: request.authUser.role,
        shop_name: request.authUser.shop_name,
        avatar_data: profile.avatar_data,
        created_at: profile.created_at,
      },
    });
  } catch (error) {
    next(error);
  }
});

authRouter.get("/profile", requireUser, async (request, response, next) => {
  try {
    const result = await databasePool.query(
      `SELECT user_row.id, user_row.name, user_row.email, user_row.role,
              user_row.avatar_data, user_row.created_at, shop.shop_name
       FROM public.users AS user_row
       JOIN public.shops AS shop ON shop.shop_id = user_row.shop_id
       WHERE user_row.id = $1 AND user_row.shop_id = $2`,
      [request.authUser.id, request.authUser.shop_id],
    );
    const profile = result.rows[0];
    if (!profile) {
      response.status(404).json({ success: false, error: "Profile not found." });
      return;
    }

    response.json({ success: true, profile });
  } catch (error) {
    next(error);
  }
});

authRouter.patch("/profile", requireUser, async (request, response, next) => {
  const validation = validateProfileUpdate(request.body);
  if (!validation.valid) {
    response.status(400).json({ success: false, error: validation.error });
    return;
  }

  try {
    const { name, avatar_data: avatarData } = validation.profile;
    const result = await databasePool.query(
      `UPDATE public.users
       SET name = $3, avatar_data = $4
       WHERE id = $1 AND shop_id = $2
       RETURNING id, name, email, role, avatar_data, created_at`,
      [request.authUser.id, request.authUser.shop_id, name, avatarData],
    );
    const profile = result.rows[0];
    if (!profile) {
      response.status(404).json({ success: false, error: "Profile not found." });
      return;
    }

    response.json({
      success: true,
      profile: { ...profile, shop_name: request.authUser.shop_name },
    });
  } catch (error) {
    next(error);
  }
});

authRouter.get(
  "/staff",
  requireUser,
  requireOwner,
  async (request, response, next) => {
    try {
      const result = await databasePool.query(
        `SELECT id, name, email, created_at
         FROM public.users
         WHERE shop_id = $1 AND role = 'staff'
         ORDER BY created_at DESC, name`,
        [request.authUser.shop_id],
      );

      response.json({ success: true, staff: result.rows });
    } catch (error) {
      next(error);
    }
  },
);

authRouter.post(
  "/staff",
  requireUser,
  requireOwner,
  staffAccountLimiter,
  async (request, response, next) => {
    const validation = validateStaffAccount(request.body);
    if (!validation.valid) {
      response.status(400).json({ success: false, error: validation.error });
      return;
    }

    const { name, email, password } = validation.staff;

    try {
      const passwordHash = await bcrypt.hash(password, 12);
      const result = await databasePool.query(
        `INSERT INTO public.users
          (shop_id, name, email, password_hash, role)
         VALUES ($1, $2, $3, $4, 'staff')
         RETURNING id, name, email, created_at`,
        [request.authUser.shop_id, name, email, passwordHash],
      );

      response.status(201).json({
        success: true,
        staff: result.rows[0],
      });
    } catch (error) {
      if (error.code === "23505") {
        response.status(409).json({
          success: false,
          error: "An account with this email already exists.",
        });
        return;
      }

      next(error);
    }
  },
);

authRouter.post("/logout", (request, response, next) => {
  if (!request.session) {
    response.clearCookie("smartstock.sid");
    response.status(200).json({ success: true });
    return;
  }

  const userId = request.session.userId;
  request.session.destroy(async (error) => {
    if (error) {
      next(error);
      return;
    }

    try {
      if (userId) {
        await databasePool.query(
          `INSERT INTO public.staff_activities (shop_id, user_id, action_type)
           SELECT shop_id, id, 'LOGOUT'
           FROM public.users
           WHERE id = $1`,
          [userId],
        );
      }
    } catch (activityError) {
      next(activityError);
      return;
    }

    response.clearCookie("smartstock.sid", {
      httpOnly: true,
      sameSite: "lax",
      secure: config.production,
      path: "/",
    });
    response.status(200).json({ success: true });
  });
});

function requireOwner(request, response, next) {
  if (request.authUser?.role !== "owner") {
    response.status(403).json({
      success: false,
      error: "Owner access is required.",
    });
    return;
  }

  next();
}

authRouter.get("/sections/:sectionId", requireUser, (request, response) => {
  const section = sectionForRole(request.params.sectionId, request.authUser.role);

  if (!section) {
    response.status(403).json({
      success: false,
      error: "You do not have access to this area.",
    });
    return;
  }

  response.json({
    success: true,
    section,
    message: "Phase 1 access control is active. Feature functionality is reserved for a later phase.",
  });
});
