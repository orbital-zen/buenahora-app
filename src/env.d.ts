/// <reference types="astro/client" />
declare namespace App {
  interface Locals {
    workspaceUser?: import("@/features/auth/types").WorkspaceMember & { workspace: unknown };
  }
}
