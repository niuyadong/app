import * as cookie from "cookie";
import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { Session } from "@contracts/constants";
import { users } from "@db/schema";
import { getSessionCookieOptions } from "./lib/cookies";
import { env } from "./lib/env";
import { createRouter, publicQuery, authedQuery } from "./middleware";
import { signSessionToken } from "./kimi/session";
import { getDb } from "./queries/connection";
import { findUserByUnionId } from "./queries/users";
import { hashPassword, localUnionId, verifyPassword } from "./password";

function setSessionCookie(
  headers: Headers,
  resHeaders: Headers,
  token: string
) {
  const opts = getSessionCookieOptions(headers);
  resHeaders.append(
    "set-cookie",
    cookie.serialize(Session.cookieName, token, {
      httpOnly: opts.httpOnly,
      path: opts.path,
      sameSite: opts.sameSite?.toLowerCase() as "lax" | "none",
      secure: opts.secure,
      maxAge: Session.maxAgeMs / 1000,
    })
  );
}

export const authRouter = createRouter({
  me: authedQuery.query(opts => opts.ctx.user),

  /** 账号密码登录（公开接口） */
  login: publicQuery
    .input(
      z.object({
        username: z.string().min(1, "请输入用户名"),
        password: z.string().min(1, "请输入密码"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const unionId = localUnionId(input.username);
      const user = await findUserByUnionId(unionId);
      if (
        !user ||
        !user.passwordHash ||
        !verifyPassword(input.password, user.passwordHash)
      ) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "用户名或密码错误",
        });
      }

      await getDb()
        .update(users)
        .set({ lastSignInAt: new Date() })
        .where(eq(users.id, user.id));

      const token = await signSessionToken({ unionId, clientId: env.appId });
      setSessionCookie(ctx.req.headers, ctx.resHeaders, token);
      return { success: true, name: user.name ?? "", role: user.role };
    }),

  /** 修改当前登录账号的密码 */
  changePassword: authedQuery
    .input(
      z.object({
        oldPassword: z.string().min(1, "请输入原密码"),
        newPassword: z.string().min(8, "新密码至少 8 位"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (
        !ctx.user.passwordHash ||
        !verifyPassword(input.oldPassword, ctx.user.passwordHash)
      ) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "原密码不正确" });
      }
      await getDb()
        .update(users)
        .set({ passwordHash: hashPassword(input.newPassword) })
        .where(eq(users.id, ctx.user.id));
      return { success: true };
    }),

  logout: authedQuery.mutation(async ({ ctx }) => {
    const opts = getSessionCookieOptions(ctx.req.headers);
    ctx.resHeaders.append(
      "set-cookie",
      cookie.serialize(Session.cookieName, "", {
        httpOnly: opts.httpOnly,
        path: opts.path,
        sameSite: opts.sameSite?.toLowerCase() as "lax" | "none",
        secure: opts.secure,
        maxAge: 0,
      })
    );
    return { success: true };
  }),
});
