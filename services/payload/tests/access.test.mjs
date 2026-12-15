import { test } from "node:test";
import assert from "node:assert/strict";
import config from "../src/payload.config.ts";
import { canView, canWrite, isAdmin } from "../src/access/permissions.ts";
const cfg = await config;
const collection = (slug) => cfg.collections.find((c) => c.slug === slug);
const req = (workspace = "a", role = "member", permissions) => ({
  user: { id: "u1", workspace, role, ...(permissions ? { permissions } : {}) },
});
function matches(where, doc) {
  if (where === true) return true;
  if (!where) return false;
  if (where.and && !where.and.every((w) => matches(w, doc))) return false;
  if (where.or && !where.or.some((w) => matches(w, doc))) return false;
  return Object.entries(where)
    .filter(([k]) => k !== "and" && k !== "or")
    .every(([key, c]) =>
      c.exists !== undefined
        ? (doc[key] !== undefined && doc[key] !== null) === c.exists
        : c.equals !== undefined
          ? doc[key] === c.equals
          : c.not_equals !== undefined
            ? doc[key] !== c.not_equals
            : c.contains !== undefined
              ? String(doc[key]).includes(c.contains)
              : true,
    );
}
test("login branding requires explicit business context and keeps authenticated branding scoped", async () => {
  const endpoint = cfg.endpoints.find((item) => item.path === "/branding");
  const logoData = "data:image/png;base64,iVBORw0KGgo=";
  const workspaces = [{ id: 1, name: "Estudio Uno" }, { id: 2, name: "Estudio Dos" }];
  const settings = workspaces.map(({ id, name }) => ({
    workspace: id, key: "settings",
    value: { name, logoData, currency: "CLP", timezone: "America/Santiago" },
  }));
  const payload = {
    find: async ({ collection, where }) => ({
      docs: (collection === "workspaces" ? workspaces : settings)
        .filter((record) => !where || matches(where, record)),
    }),
  };
  const branding = async (query = "", user) => (await endpoint.handler({
    payload, user, url: "https://payload.test/api/branding" + query,
  })).json();
  assert.deepEqual(await branding(), {});
  assert.deepEqual(await branding("?workspace=1"), { name: "Estudio Uno", logoData });
  assert.deepEqual(await branding("?workspace=2"), { name: "Estudio Dos", logoData });
  assert.deepEqual(await branding("?workspace=99"), {});
  assert.deepEqual(await branding("?workspace=2", { workspace: 1 }), {
    name: "Estudio Uno", logoData, currency: "CLP", timezone: "America/Santiago",
  });
});
test("only administrators manage teammates; users cannot promote themselves or modify the owner", () => {
  const c = collection("users");
  for (const role of ["member", "viewer"])
    assert.equal(c.access.create({ req: req("a", role) }), false);
  for (const role of ["owner", "admin"])
    assert.equal(c.access.create({ req: req("a", role) }), true);
  const own = req("a", "admin");
  for (const field of ["role", "permissions", "disabled"]) {
    const access = c.fields.find((f) => f.name === field).access.update;
    assert.equal(access({ req: own, doc: { id: "u1", role: "admin" } }), false);
    assert.equal(
      access({ req: own, doc: { id: "owner", role: "owner" } }),
      false,
    );
    assert.equal(
      access({ req: own, doc: { id: "member", role: "member" } }),
      true,
    );
  }
  const data = c.hooks.beforeValidate[0]({
    data: { workspace: "victim", role: "owner" },
    req: req("a", "owner"),
    operation: "create",
  });
  assert.equal(data.workspace, "a");
  assert.equal(data.role, "member");
  const removal = c.access.delete({ req: own });
  const discarded = { id: "u2", workspace: "a", role: "member", disabled: true, deletedAt: "2026-11-16" };
  assert.equal(matches(removal, discarded), true);
  for (const override of [{ id: "u1" }, { role: "owner" }, { workspace: "b" }, { disabled: false }, { deletedAt: null }])
    assert.equal(matches(removal, { ...discarded, ...override }), false);
  assert.equal(c.access.delete({ req: req() }), false);
});
test("notifications can only be read, updated or deleted by their recipient", () => {
  const c = collection("notifications");
  for (const action of ["read", "update", "delete"]) {
    const scope = c.access[action]({ req: req() });
    assert.equal(matches(scope, { workspace: "a", recipient: "u1",kind:"message" }), true);
    assert.equal(matches(scope, { workspace: "a", recipient: "u2" }), false);
    assert.equal(matches(scope, { workspace: "b", recipient: "u1" }), false);
  }
  assert.equal(c.access.create({ req: req("a", "owner") }), false);
  assert.equal(matches(c.access.read({ req: req("a", "member", ["pages"]) }),{workspace:"a",recipient:"u1",kind:"message"}),true);
  for (const f of c.fields.filter((f) =>
    ["workspace", "recipient", "key", "taskId", "commentId", "text"].includes(
      f.name,
    ),
  ))
    assert.equal(f.access.update(), false);
});
test("workspace access remains scoped and registration rejects invalid codes before database work", async () => {
  const c = collection("workspaces");
  assert.equal(c.access.create({ req: req("a", "owner") }), false);
  assert.deepEqual(c.access.read({ req: req("a") }), { id: { equals: "a" } });
  const endpoint = cfg.endpoints.find((e) => e.path === "/register-workspace");
  const r = await endpoint.handler({ json: async () => ({ code: "invalid" }) });
  assert.equal(r.status, 403);
});



test("store and files remain admin-only even with forged explicit permissions", () => {
  for (const role of ["member", "viewer"])
    for (const section of [
      "orders",
      "invoices",
      "documents",
      "analytics",
      "settings",
    ])
      assert.equal(canView(req("a", role, [section]).user, section), false);
  assert.equal(
    collection("files").access.read({ req: req("a", "member", ["documents"]) }),
    false,
  );
  const scope = collection("files").access.read({ req: req("a", "admin") });
  assert.equal(matches(scope, { workspace: "a" }), true);
  assert.equal(matches(scope, { workspace: "b" }), false);
});
test("meeting directory requires calendar write permission and is scoped to the organization", async () => {
  const endpoint = cfg.endpoints.find((e) => e.path === "/meeting-directory");
  assert.ok(endpoint);
  const denied = await endpoint.handler(req("a", "viewer", ["calendar"]));
  assert.equal(denied.status, 403);
  let query;
  const result = await endpoint.handler({
    ...req("a", "member", ["calendar"]),
    payload: {
      find: async (args) => {
        query = args;
        return { docs: [{ id: "u2", name: "QA", email: "qa@example.com" }] };
      },
    },
  });
  assert.equal(result.status, 200);
  assert.equal(matches(query.where, { workspace: "a", disabled: false }), true);
  assert.equal(
    matches(query.where, { workspace: "b", disabled: false }),
    false,
  );
  assert.equal(matches(query.where, { workspace: "a", disabled: true }), false);
});

test('shared files keep other workspaces and restricted users out',async()=>{
 const c=collection('workspace-files');
 const allowed=req('a','member',['files']),denied=req('a','member',['tasks']),reader=req('a','viewer',['files']);
 assert.equal(await c.access.create({req:allowed}),true);
 const where=await c.access.read({req:allowed});assert.equal(matches(where,{workspace:'a'}),true);assert.equal(matches(where,{workspace:'b'}),false);
 assert.equal(await c.access.read({req:denied}),false);assert.equal(await c.access.create({req:reader}),false);assert.equal(await c.access.update({req:reader}),false);assert.equal(await c.access.delete({req:reader}),false);
 const removal=await c.access.delete({req:allowed});
 assert.equal(matches(removal,{workspace:'a',deletedAt:'2026-11-16'}),true);
 assert.equal(matches(removal,{workspace:'a'}),false);
 assert.equal(matches(removal,{workspace:'b',deletedAt:'2026-11-16'}),false);
 const data={workspace:'b',title:'Fixture'};c.hooks.beforeValidate[0]({data,req:allowed,originalDoc:null});assert.equal(data.workspace,'a');
});
test('shared file uploads accept SVG, limit size and reject executable formats',async()=>{
 const {validWorkspaceFile,MAX_WORKSPACE_FILE,workspaceFileCategory}=await import('../src/features/documents/policy.ts');
 assert.equal(validWorkspaceFile('application/pdf',MAX_WORKSPACE_FILE),true);assert.equal(validWorkspaceFile('application/pdf',MAX_WORKSPACE_FILE+1),false);assert.equal(validWorkspaceFile('image/png',0),false);assert.equal(validWorkspaceFile('text/html',100),false);assert.equal(validWorkspaceFile('image/svg+xml',100),true);assert.equal(validWorkspaceFile('application/x-msdownload',100),false);assert.equal(workspaceFileCategory('application/pdf'),'pdf');assert.equal(workspaceFileCategory('video/mp4'),'video');
});

test('folders share file permissions and derive their tenant and unique key on the server',async()=>{
 const folders=collection('workspace-folders'),allowed=req('a','member',['files']),reader=req('a','viewer',['files']),denied=req('a','member',['tasks']);
 assert.equal(folders.access.create({req:allowed}),true);assert.equal(folders.access.create({req:reader}),false);assert.equal(folders.access.read({req:denied}),false);
 const scope=folders.access.read({req:allowed});assert.equal(matches(scope,{workspace:'a'}),true);assert.equal(matches(scope,{workspace:'b'}),false);
 const data=await folders.hooks.beforeValidate[0]({req:allowed,data:{name:'  Campañas   2026 ',workspace:'b',key:'forged'}});
 assert.equal(data.workspace,'a');assert.equal(data.name,'Campañas 2026');assert.equal(data.key,'a:campañas 2026');
 assert.throws(()=>folders.hooks.beforeValidate[0]({req:reader,data:{name:'Carpeta'}}));
});
test('file moves reject foreign folders and keep unfiled uploads compatible',async()=>{
 const {validateFileFolder}=await import('../src/features/documents/folders.ts');
 const request={...req('a','member',['files']),payload:{find:async args=>{assert.equal(args.overrideAccess,false);assert.ok(JSON.stringify(args.where).includes('"a"'));return {docs:[]};}}};
 await assert.rejects(()=>validateFileFolder({data:{folder:42},req:request}),/carpeta no está disponible/);
 await assert.rejects(()=>validateFileFolder({data:{folder:'../foreign'},req:request}),/Carpeta no válida/);
 assert.deepEqual(await validateFileFolder({data:{folder:null},req:request}),{folder:null});
 assert.deepEqual(await validateFileFolder({data:{title:'Sin carpeta'},req:request}),{title:'Sin carpeta'});
 const valid={...request,payload:{find:async()=>({docs:[{id:4}]})}};assert.deepEqual(await validateFileFolder({data:{folder:'4'},req:valid}),{folder:4});
});