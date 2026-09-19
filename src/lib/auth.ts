import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "./prisma";
import bcrypt from "bcryptjs";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email/Username", type: "text" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Missing credentials");
        }

        // Super Admin Credentials
        const SUPER_ADMIN_EMAIL = "thevinuperera5@gmail.com";
        const SUPER_ADMIN_PASSWORD = "20032003";

<<<<<<< HEAD
        // Check for hardcoded super admin
=======
        // Check if it's the Super Admin
>>>>>>> 5e213f44cc4543adbc641ee8c2c67edc730c667c
        if (
          credentials.email === SUPER_ADMIN_EMAIL &&
          credentials.password === SUPER_ADMIN_PASSWORD
        ) {
          return {
            id: "super-admin",
            email: SUPER_ADMIN_EMAIL,
<<<<<<< HEAD
            role: "SUPER_ADMIN",
            mustChangePassword: false,
            restaurantId: null,
          };
        }

        // Check in database by email or username
        const user = await prisma.user.findFirst({
          where: {
            OR: [
              { email: credentials.email },
              { username: credentials.email },
            ],
          },
        });

        if (!user) {
          throw new Error("Invalid credentials");
        }

        // Verify password
        const passwordMatch = await bcrypt.compare(credentials.password, user.password);

        if (!passwordMatch) {
          throw new Error("Invalid credentials");
=======
            role: "super-admin",
          };
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email }
        });

        if (!user) {
          throw new Error("Invalid email or password");
        }

        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) {
          throw new Error("Invalid email or password");
>>>>>>> 5e213f44cc4543adbc641ee8c2c67edc730c667c
        }

        return {
          id: user.id,
          email: user.email,
<<<<<<< HEAD
          role: user.role,
          mustChangePassword: user.mustChangePassword,
          restaurantId: user.restaurantId,
=======
          role: "admin",
>>>>>>> 5e213f44cc4543adbc641ee8c2c67edc730c667c
        };
      }
    })
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
<<<<<<< HEAD
    signIn: "/super-admin/login",
=======
    signIn: "/auth/signin",
>>>>>>> 5e213f44cc4543adbc641ee8c2c67edc730c667c
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
<<<<<<< HEAD
        token.role = user.role;
        token.mustChangePassword = user.mustChangePassword;
        token.restaurantId = user.restaurantId;
=======
        // @ts-ignore
        token.role = user.role;
>>>>>>> 5e213f44cc4543adbc641ee8c2c67edc730c667c
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
<<<<<<< HEAD
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.mustChangePassword = token.mustChangePassword as boolean;
        session.user.restaurantId = token.restaurantId as string | null;
=======
        (session.user as any).id = token.id as string;
        (session.user as any).role = token.role as string;
>>>>>>> 5e213f44cc4543adbc641ee8c2c67edc730c667c
      }
      return session;
    }
  },
  secret: process.env.NEXTAUTH_SECRET || "fallback_secret_for_development_only",
};
