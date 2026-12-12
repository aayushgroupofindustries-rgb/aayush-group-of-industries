import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization") || "";
    if (!authHeader.startsWith("Bearer ")) return reply({ error: "Sign in required." }, 401);

    const callerClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const { data: { user: caller }, error: callerError } = await callerClient.auth.getUser();
    if (callerError || !caller) return reply({ error: "Invalid session." }, 401);
    if (caller.app_metadata?.role !== "admin") return reply({ error: "Only an authorized administrator can manage employees." }, 403);

    const admin = createClient(url, service);
    const body = await req.json();
    const action = body.action;

    if (action === "list") {
      const { data, error } = await admin.from("employees").select("id,full_name,mobile,active,must_change_password,created_at").order("created_at", { ascending: false });
      if (error) throw error;
      return reply({ employees: data || [] });
    }

    if (action === "create") {
      const full_name = String(body.full_name || "").trim();
      const mobile = String(body.mobile || "").trim();
      const password = String(body.password || "");
      if (!full_name || !/^[6-9][0-9]{9}$/.test(mobile) || password.length < 8)
        return reply({ error: "Enter a name, valid 10-digit mobile number, and password of at least 8 characters." }, 400);
      const email = mobile + "@employees.aayushgroup.local";
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email, password, email_confirm: true,
        app_metadata: { role: "employee" },
        user_metadata: { full_name, mobile, must_change_password: true }
      });
      if (createError) throw createError;
      const { error: insertError } = await admin.from("employees").insert({
        auth_user_id: created.user.id, full_name, mobile, active: true, must_change_password: true
      });
      if (insertError) {
        await admin.auth.admin.deleteUser(created.user.id);
        throw insertError;
      }
      return reply({ message: "Employee account created. Employee must change the temporary password after first login." });
    }

    const employeeId = String(body.employee_id || "");
    const { data: employee, error: findError } = await admin.from("employees").select("*").eq("id", employeeId).single();
    if (findError || !employee) return reply({ error: "Employee not found." }, 404);

    if (action === "reset") {
      const password = String(body.password || "");
      if (password.length < 8) return reply({ error: "Password must contain at least 8 characters." }, 400);
      const { error } = await admin.auth.admin.updateUserById(employee.auth_user_id, {
        password, user_metadata: { must_change_password: true }
      });
      if (error) throw error;
      const { error: updateError } = await admin.from("employees").update({ must_change_password: true }).eq("id", employeeId);
      if (updateError) throw updateError;
      return reply({ message: "Temporary password reset. Employee must change it at next login." });
    }

    if (action === "toggle") {
      const active = Boolean(body.active);
      const { error } = await admin.auth.admin.updateUserById(employee.auth_user_id, {
        ban_duration: active ? "none" : "876000h"
      });
      if (error) throw error;
      const { error: updateError } = await admin.from("employees").update({ active }).eq("id", employeeId);
      if (updateError) throw updateError;
      return reply({ message: active ? "Employee activated." : "Employee deactivated." });
    }

    return reply({ error: "Unsupported action." }, 400);
  } catch (error) {
    return reply({ error: error instanceof Error ? error.message : "Unexpected server error." }, 500);
  }
});
