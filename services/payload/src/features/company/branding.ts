import type {Endpoint} from 'payload';
import {workspaceId} from '../../access/policies.ts';
import {validLogo} from '../../lib/formats.ts';
import {validBusinessPalette} from './palette.ts';
const jsonRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
export const brandingEndpoint:Endpoint={
      path: "/branding",
      method: "get",
      handler: async (req) => {
        const authenticated = !!req.user && !req.user.disabled;
        const url = new URL(req.url!);
        const business = url.searchParams.get("workspace");
        let workspace = authenticated ? workspaceId(req.user) : undefined;
        let workspaceName: string | undefined;
        if (!authenticated && business && /^\d+$/.test(business)) {
          const result = await req.payload.find({
            collection: "workspaces",
            where: { id: { equals: Number(business) } },
            limit: 1, depth: 0, overrideAccess: true, req,
          });
          workspace = result.docs[0]?.id;
          workspaceName = result.docs[0]?.name;
        }
        if (!workspace) return Response.json({});
        const result = await req.payload.find({
          collection: "documents",
          where: {
            and: [
              { workspace: { equals: workspace } },
              { key: { equals: "settings" } },
              { deletedAt: { exists: false } },
            ],
          },
          limit: 1,
          depth: 0,
          overrideAccess: true,
          req,
        });
        const value = jsonRecord(result.docs[0]?.value);
        return Response.json({
          name: value.name || workspaceName,
          logoData: validLogo(value.logoData) ? value.logoData : undefined,
          ...(authenticated ? { currency: value.currency, timezone: value.timezone, palette: validBusinessPalette(value.palette) ? value.palette : undefined } : {}),
        });
      },
    };
