import assert from "node:assert/strict";
const base = process.env.SAAS_TEST_URL || "http://127.0.0.1:4345";
const app = await fetch(base + "/app", { redirect: "manual" });
assert.equal(app.status, 302);
assert.equal(app.headers.get("location"), "/acceso");
assert.ok(!(await app.text()).includes('id="workspace-main"'));
const demo = await fetch(base + "/app?demo=1");
assert.equal(demo.status, 200);
assert.ok((await demo.text()).includes('id="workspace-main"'));
const login = await fetch(base + "/acceso");
assert.equal(login.status, 200);
const html = await login.text();
assert.ok(!html.includes('href="/acceso/registro"'));
assert.equal((await fetch(base + "/api/saas/documents")).status, 401);
assert.equal((await fetch(base + "/api/saas/integrations")).status, 401);
assert.equal(
  (
    await fetch(base + "/api/saas/documents", {
      method: "PUT",
      headers: {
        Origin: "https://untrusted.example",
        "Content-Type": "application/json",
      },
      body: "{}",
    })
  ).status,
  403,
);
assert.equal(
  (
    await fetch(base + "/api/saas/documents", {
      method: "PUT",
      headers: { Origin: base, "Content-Type": "application/json" },
      body: "{}",
    })
  ).status,
  401,
);
const auth = await fetch(base + "/api/saas/auth", {
  method: "POST",
  headers: { Origin: "https://untrusted.example" },
  body: new URLSearchParams({ action: "login" }),
  redirect: "manual",
});
assert.ok([303, 403].includes(auth.status));
if (auth.status === 303)
  assert.equal(auth.headers.get("location"), "/acceso?error=origin");
for (const path of [
  "team",
  "vault",
  "comments",
  "notifications",
  "files",
  "orders",
  "profile",
])
  assert.equal((await fetch(base + "/api/saas/" + path)).status, 401);
for (const [path, method] of [
  ["profile/password", "POST"],
  ["notifications", "DELETE"],
  ["trash", "DELETE"],
]) {
  const response = await fetch(base + "/api/saas/" + path, {
    method,
    headers: { Origin: base, "Content-Type": "application/json" },
    body: "{}",
  });
  assert.equal(response.status, 401, path);
}
for (const route of [
  "/app/espacios",
  "/app/espacios/mi-negocio",
  "/app/tareas",
  "/app/configuracion/empresa",
  "/app/configuracion/redes-sociales",
  "/app/configuracion/integraciones",
  "/app/perfil",
  "/app/mi-area-privada/paginas",
  "/app/mi-area-privada/tareas",
])
  assert.equal((await fetch(base + route + "?demo=1")).status, 200, route);
assert.equal((await fetch(base + "/api/saas/search?q=pedido")).status, 401);
assert.equal((await fetch(base + "/api/saas/google/meet")).status, 401);
assert.equal(
  (
    await fetch(base + "/api/saas/google/meet", {
      method: "POST",
      headers: {
        Origin: "https://untrusted.example",
        "Content-Type": "application/json",
      },
      body: "{}",
    })
  ).status,
  403,
);
assert.equal(
  (
    await fetch(base + "/api/saas/google/meet", {
      method: "POST",
      headers: { Origin: base, "Content-Type": "application/json" },
      body: "{}",
    })
  ).status,
  401,
);
assert.equal((await fetch(base + "/app/buscar?q=pedido&demo=1")).status, 200);
console.log(
  "29 HTTP checks passed: app, login, hidden registration, authentication and origin restrictions.",
);
for(const path of ['/app/papelera','/app/mi-area-privada','/app/tienda/clientes','/app/tienda/clientes/ver/1'])assert.equal((await fetch(base+path)).status,200);
for(const path of ['/api/saas/trash','/api/saas/customers'])assert.equal((await fetch(base+path)).status,401);
for(const [path,method] of [['/api/saas/trash','PATCH'],['/api/saas/notifications','POST'],['/api/saas/files','DELETE']])assert.equal((await fetch(base+path,{method,headers:{Origin:'https://untrusted.example','Content-Type':'application/json'},body:'{}'})).status,403);
console.log('Additional checks: private, clients, trash routes and API guards passed.');
for(const path of ['/app/notas','/app/notas/detalle/guia','/app/mi-area-privada/notas','/app/mi-area-privada/tareas/tableros/personal','/app/paginas'])assert.equal((await fetch(base+path)).status,200);
console.log('Notes and private board routes passed.');
for (const origin of ['https://untrusted.example',base]) {
 const result=await fetch(base+'/api/saas/integrations',{method:'DELETE',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({provider:'woo'})});
 assert.equal(result.status,403);
}
console.log('Store disconnection origin and authentication guards passed.');
