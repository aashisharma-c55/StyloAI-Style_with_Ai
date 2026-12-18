
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const SignupSchema = z.object({
  username: z.string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/, "Username must be 3–20 characters (letters, numbers or underscores)."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const Route = createFileRoute("/api/auth/username-signup")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const parsed = SignupSchema.safeParse(body);

          if (!parsed.success) {
            return Response.json(
              { error: parsed.error.issues[0]?.message ?? "Invalid input" },
              { status: 400 }
            );
          }

          const { username, password } = parsed.data;

          const { data: existing } = await supabaseAdmin
            .from("profiles")
            .select("id")
            .ilike("username", username)
            .maybeSingle();

          if (existing) {
            return Response.json(
              { error: "Username is already taken." },
              { status: 409 }
            );
          }

          // Internal alias: users sign in with their username, not this address.
          const email = `${username}@users.closetiq.invalid`;

          const { data, error } = await supabaseAdmin.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
            user_metadata: {
              username,
              full_name: username,
            },
          });

          if (error) {
            return Response.json({ error: error.message }, { status: 400 });
          }

          const { error: profileError } = await supabaseAdmin
            .from("profiles")
            .update({ username, display_name: username })
            .eq("id", data.user.id);

          if (profileError) {
            await supabaseAdmin.auth.admin.deleteUser(data.user.id);
            return Response.json(
              { error: "Could not create your profile. Please try again." },
              { status: 500 }
            );
          }

          return Response.json({ success: true });
        } catch {
          return Response.json(
            { error: "Unable to create account." },
            { status: 500 }
          );
        }
      },
    },
  },
});
