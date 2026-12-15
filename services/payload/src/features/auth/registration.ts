import type {Endpoint} from 'payload';
import {timingSafeEqual} from 'node:crypto';
import {welcomeMail,logAccountMail} from '../notifications/mail.ts';
export const registrationEndpoint:Endpoint={
      path: "/register-workspace",
      method: "post",
      handler: async (req) => {
        const body = await req.json?.();
        const expected = process.env.REGISTRATION_CODE || "";
        const actual = String(body?.code || "");
        const codeOk =
          expected.length >= 16 &&
          Buffer.byteLength(actual) === Buffer.byteLength(expected) &&
          timingSafeEqual(Buffer.from(actual), Buffer.from(expected));
        if (!codeOk)
          return Response.json(
            { error: "Invalid registration" },
            { status: 403 },
          );
        if (
          typeof body.email !== "string" ||
          typeof body.password !== "string" ||
          body.password.length < 12 ||
          body.password.length > 128 ||
          typeof body.name !== "string" ||
          !body.name.trim() ||
          typeof body.business !== "string" ||
          !body.business.trim()
        )
          return Response.json({ error: "Invalid data" }, { status: 400 });
        const transactionID = await req.payload.db.beginTransaction();
        if (!transactionID)
          return Response.json(
            { error: "Database unavailable" },
            { status: 503 },
          );
        req.transactionID = transactionID;
        try {
          const workspace = await req.payload.create({
            collection: "workspaces",
            data: { name: body.business.slice(0, 80) },
            req,
            overrideAccess: true,
          });
          const user = await req.payload.create({
            collection: "users",
            data: {
              email: body.email,
              password: body.password,
              name: body.name.slice(0, 80),
              role: "owner",
              workspace: workspace.id,
            },
            req,
            overrideAccess: true,
          });
          await req.payload.db.commitTransaction(transactionID);
          // A mail error cannot roll back an already-created account.
          const delivery=await welcomeMail(user,workspace).catch(()=>({status:"unavailable" as const,message:"No se pudo confirmar el correo de bienvenida."}));
          logAccountMail("welcome",delivery,req.payload.logger);
          return Response.json({ id: user.id, emailStatus:delivery.status }, { status: 201 });
        } catch {
          await req.payload.db.rollbackTransaction(transactionID);
          return Response.json(
            { error: "Could not register" },
            { status: 400 },
          );
        }
      },
    };
