import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email/Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Missing credentials");
        }

        const identifier = credentials.email.trim();
        const user = await prisma.user.findFirst({
          where: {
            OR: [
              { email: { equals: identifier, mode: "insensitive" } },
              { username: { equals: identifier, mode: "insensitive" } },
            ],
          },
        });

        if (user) {
          const isValid = await bcrypt.compare(credentials.password, user.password);
          if (!isValid) {
            throw new Error("Invalid email/username or password");
          }

          return {
            id: user.id,
            email: user.email,
            name:
              [user.firstName, user.lastName].filter(Boolean).join(" ") ||
              user.username ||
              user.email,
            role: user.role,
            mustChangePassword: user.mustChangePassword,
            restaurantId: user.restaurantId,
          };
        }

        const superAdmin = await prisma.superAdmin.findFirst({
          where: {
            Email: { equals: identifier, mode: "insensitive" },
          },
        });

        if (superAdmin) {
          const isSuperAdminValid = await bcrypt.compare(
            credentials.password,
            superAdmin.PasswordHash
          );
          if (!isSuperAdminValid) {
            throw new Error("Invalid email/username or password");
          }

          return {
            id: superAdmin.SuperAdminID,
            email: superAdmin.Email,
            name: superAdmin.Name,
            role: "SUPER_ADMIN",
            mustChangePassword: false,
            restaurantId: null,
          };
        }

        const restaurantAdmin = await prisma.restaurantAdmin.findFirst({
          where: {
            OR: [
              { Email: { equals: identifier, mode: "insensitive" } },
              { Name: { equals: identifier, mode: "insensitive" } },
            ],
          },
        });

        if (!restaurantAdmin) {
          throw new Error("Invalid email/username or password");
        }

        const isRestAdminValid = await bcrypt.compare(
          credentials.password,
          restaurantAdmin.Password
        );
        if (!isRestAdminValid) {
          throw new Error("Invalid email/username or password");
        }

        return {
          id: restaurantAdmin.AdminID,
          email: restaurantAdmin.Email,
          name: restaurantAdmin.Name,
          role: "RESTAURANT_ADMIN",
          mustChangePassword: false,
          restaurantId: restaurantAdmin.RestaurantID,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/super-admin/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.mustChangePassword = user.mustChangePassword;
        token.restaurantId = user.restaurantId;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.mustChangePassword = token.mustChangePassword as boolean;
        session.user.restaurantId = token.restaurantId as string | null;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET || "fallback_secret_for_development_only",
};
